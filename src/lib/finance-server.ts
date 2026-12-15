/** Financeiro ligado ao resto do sistema: orçamento aprovado, compras, folha. */
import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { db, schema } from "../db";
import { addDays, partnerCommission, quoteReceivables, round2, statusAfterPayment } from "./finance";
import type { Tx } from "./operations-server";

const fe = schema.financialEntries;

/** Orçamento aprovado → entrada + saldo na entrega (não duplica). */
export async function createQuoteReceivables(tx: Tx, quoteId: number, userId: number | null) {
  const [exists] = await tx.select({ id: fe.id }).from(fe).where(and(eq(fe.quoteId, quoteId), eq(fe.type, "RECEBER"), ne(fe.status, "CANCELADO"))).limit(1);
  if (exists) return;
  const [q] = await tx.select().from(schema.quotes).where(eq(schema.quotes.id, quoteId));
  if (!q || Number(q.total) <= 0) return;
  const [s] = await tx.select({ down: schema.settings.downPaymentPercent }).from(schema.settings);
  const [op] = await tx.select({ due: schema.productionOrders.dueDate }).from(schema.productionOrders).where(eq(schema.productionOrders.quoteId, quoteId));
  const approved = (q.approvedAt ?? new Date()).toISOString().slice(0, 10);
  const parts = quoteReceivables(Number(q.total), Number(s?.down ?? 50), approved, op?.due ?? null);
  if (!parts.length) return;
  await tx.insert(fe).values(
    parts.map((p, i) => ({
      type: "RECEBER" as const,
      description: `Orçamento ${q.number}: ${p.label}`,
      category: "Vendas",
      amount: String(p.amount),
      dueDate: p.dueDate,
      installment: i + 1,
      installments: parts.length,
      customerId: q.customerId,
      quoteId,
      createdById: userId,
    })),
  );
}

/** Orçamento aprovado → conta a pagar de cada serviço terceirizado (não duplica). */
export async function createOutsourcedPayables(tx: Tx, quoteId: number, userId: number | null) {
  const [exists] = await tx
    .select({ id: fe.id })
    .from(fe)
    .where(and(eq(fe.quoteId, quoteId), eq(fe.type, "PAGAR"), eq(fe.category, "Serviços terceirizados"), ne(fe.status, "CANCELADO")))
    .limit(1);
  if (exists) return;
  const [q] = await tx.select().from(schema.quotes).where(eq(schema.quotes.id, quoteId));
  if (!q) return;
  const items = await tx.select().from(schema.quoteItems).where(eq(schema.quoteItems.quoteId, quoteId));
  const [op] = await tx.select({ due: schema.productionOrders.dueDate }).from(schema.productionOrders).where(eq(schema.productionOrders.quoteId, quoteId));
  const approved = (q.approvedAt ?? new Date()).toISOString().slice(0, 10);
  const rows = items.flatMap((it) => {
    if (it.calc?.kind !== "TERCEIRIZADO") return [];
    const amount = round2(Number(it.calc.input.cost) * Number(it.quantity));
    if (amount <= 0) return [];
    return [{
      type: "PAGAR" as const,
      description: `Orçamento ${q.number}: ${it.description}`.slice(0, 200),
      category: "Serviços terceirizados",
      amount: String(amount),
      dueDate: op?.due ?? addDays(approved, 15),
      supplierId: it.calc.input.supplierId,
      quoteId,
      createdById: userId,
    }];
  });
  if (rows.length) await tx.insert(fe).values(rows);
}

/** Orçamento desaprovado/cancelado: cancela o que ainda não foi recebido. */
export async function cancelQuoteReceivables(tx: Tx, quoteId: number) {
  await tx.update(fe).set({ status: "CANCELADO" }).where(and(eq(fe.quoteId, quoteId), eq(fe.status, "ABERTO")));
}

/** Pedido enviado → conta a pagar no vencimento previsto. Cancelado → cancela. Recebido em parte e encerrado → ajusta ao que chegou. */
export async function syncPurchasePayable(tx: Tx, poId: number, userId: number | null) {
  const [po] = await tx.select().from(schema.purchaseOrders).where(eq(schema.purchaseOrders.id, poId));
  if (!po) return;
  const [entry] = await tx.select().from(fe).where(and(eq(fe.purchaseOrderId, poId), eq(fe.type, "PAGAR"))).limit(1);
  if (po.status === "RASCUNHO") {
    if (entry && entry.status === "ABERTO") await tx.delete(fe).where(eq(fe.id, entry.id));
    return;
  }
  if (po.status === "CANCELADO") {
    if (entry && entry.status === "ABERTO") await tx.update(fe).set({ status: "CANCELADO" }).where(eq(fe.id, entry.id));
    return;
  }
  let amount = Number(po.total);
  if (po.status === "RECEBIDO") {
    const [r] = await tx
      .select({ v: sql<string>`coalesce(sum(${schema.purchaseOrderItems.receivedQty} * ${schema.purchaseOrderItems.unitCost}), 0)` })
      .from(schema.purchaseOrderItems)
      .where(eq(schema.purchaseOrderItems.purchaseOrderId, poId));
    amount = round2(Number(r.v) + Number(po.freight));
  }
  const [sup] = await tx.select({ name: schema.suppliers.name }).from(schema.suppliers).where(eq(schema.suppliers.id, po.supplierId));
  if (!entry) {
    await tx.insert(fe).values({
      type: "PAGAR",
      description: `Compra ${po.number} · ${sup?.name ?? ""}`.trim(),
      category: "Insumos",
      amount: String(amount),
      dueDate: po.expectedDate ?? new Date().toISOString().slice(0, 10),
      supplierId: po.supplierId,
      purchaseOrderId: poId,
      createdById: userId,
    });
  } else if (entry.status !== "CANCELADO" && Math.abs(Number(entry.amount) - amount) > 0.005) {
    await tx.update(fe).set({ amount: String(amount), status: statusAfterPayment(amount, Number(entry.paidAmount)) }).where(eq(fe.id, entry.id));
  }
}

export async function registerPayment(
  tx: Tx,
  entryId: number,
  p: { accountId: number; date: string; amount: number; method: string; userId: number | null },
) {
  const [e] = await tx.select().from(fe).where(eq(fe.id, entryId)).for("update");
  if (!e || e.status === "CANCELADO") throw new Error("Título não encontrado ou cancelado.");
  if (!(p.amount > 0)) throw new Error("Informe o valor.");
  const [pay] = await tx.insert(schema.financialPayments).values({ entryId, accountId: p.accountId, date: p.date, amount: String(p.amount), method: p.method, userId: p.userId }).returning({ id: schema.financialPayments.id });
  const paid = round2(Number(e.paidAmount) + p.amount);
  const status = statusAfterPayment(Number(e.amount), paid);
  await tx.update(fe).set({ paidAmount: String(paid), status, paidAt: status === "PAGO" ? p.date : null }).where(eq(fe.id, entryId));
  if (e.type === "RECEBER" && e.quoteId) await createPartnerCommission(tx, e.quoteId, pay.id, p.amount, p.date, p.userId);
}

/** Cliente pagou → comissão do parceiro que indicou, proporcional ao que entrou (vence em 7 dias). */
async function createPartnerCommission(tx: Tx, quoteId: number, paymentId: number, received: number, date: string, userId: number | null) {
  const [q] = await tx
    .select({ number: schema.quotes.number, partnerId: schema.quotes.partnerId, pct: schema.quotes.partnerCommissionPercent, partner: schema.partners.name })
    .from(schema.quotes)
    .leftJoin(schema.partners, eq(schema.partners.id, schema.quotes.partnerId))
    .where(eq(schema.quotes.id, quoteId));
  const amount = partnerCommission(received, Number(q?.pct ?? 0));
  if (!q?.partnerId || amount <= 0) return;
  await tx.insert(fe).values({
    type: "PAGAR",
    description: `Comissão ${q.partner}: orçamento ${q.number}`,
    category: "Comissões",
    amount: String(amount),
    dueDate: addDays(date, 7),
    partnerId: q.partnerId,
    quoteId,
    sourcePaymentId: paymentId,
    notes: `${Number(q.pct).toLocaleString("pt-BR")}% sobre ${received.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} recebidos do cliente.`,
    createdById: userId,
  });
}

/** Desfaz um pagamento lançado errado. */
export async function deletePayment(tx: Tx, paymentId: number) {
  const [pay] = await tx.delete(schema.financialPayments).where(eq(schema.financialPayments.id, paymentId)).returning();
  if (!pay) return;
  // comissão gerada por este recebimento: apaga se ainda não foi paga
  await tx.delete(fe).where(and(eq(fe.sourcePaymentId, paymentId), eq(fe.status, "ABERTO")));
  const [e] = await tx.select().from(fe).where(eq(fe.id, pay.entryId));
  const paid = round2(Number(e.paidAmount) - Number(pay.amount));
  await tx.update(fe).set({ paidAmount: String(paid), status: statusAfterPayment(Number(e.amount), paid), paidAt: null }).where(eq(fe.id, e.id));
  return e.id;
}

/** Saldo de cada conta: saldo inicial + recebimentos − pagamentos. */
export async function accountBalances() {
  const accounts = await db.select().from(schema.financialAccounts).orderBy(schema.financialAccounts.id);
  const moves = await db
    .select({
      accountId: schema.financialPayments.accountId,
      net: sql<string>`sum(case when ${fe.type} = 'RECEBER' then ${schema.financialPayments.amount} else -${schema.financialPayments.amount} end)`,
    })
    .from(schema.financialPayments)
    .innerJoin(fe, eq(fe.id, schema.financialPayments.entryId))
    .groupBy(schema.financialPayments.accountId);
  const net = new Map(moves.map((m) => [m.accountId, Number(m.net)]));
  return accounts.map((a) => ({ ...a, balance: round2(Number(a.openingBalance) + (net.get(a.id) ?? 0)) }));
}

export async function openEntries() {
  return db.select().from(fe).where(inArray(fe.status, ["ABERTO", "PARCIAL"]));
}
