/** Cancelar (ou recusar/reabrir) um orçamento que já foi aprovado: OP, estoque e financeiro juntos. */
import "server-only";
import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { round2 } from "./finance";
import { reverseMaterials, type Tx } from "./operations-server";
import { dateTimeBR, todayISO } from "./format";

const fe = schema.financialEntries;

/** O que vai acontecer, para mostrar antes de confirmar. */
export async function cancelPreview(quoteId: number) {
  const [op] = await db.select().from(schema.productionOrders).where(eq(schema.productionOrders.quoteId, quoteId));
  const entries = await db.select().from(fe).where(and(eq(fe.quoteId, quoteId), ne(fe.status, "CANCELADO")));
  const receivable = entries.filter((e) => e.type === "RECEBER");
  const received = round2(receivable.reduce((s, e) => s + Number(e.paidAmount), 0));
  const toCancel = receivable.filter((e) => e.status !== "PAGO").reduce((s, e) => s + Number(e.amount) - Number(e.paidAmount), 0);
  const payables = entries.filter((e) => e.type === "PAGAR" && ["ABERTO", "PARCIAL"].includes(e.status));
  return { op: op ?? null, received, openReceivable: round2(toCancel), payables };
}

export type CancelChoice = {
  status: "CANCELADO" | "RECUSADO" | "RASCUNHO" | "ENVIADO";
  /** o que fazer com o que o cliente já pagou */
  paid: "DEVOLVER" | "MANTER";
  reason: string;
};

export async function cancelApprovedQuoteTx(tx: Tx, quoteId: number, userId: number | null, c: CancelChoice) {
  const [q] = await tx.select().from(schema.quotes).where(eq(schema.quotes.id, quoteId)).for("update");
  if (!q) throw new Error("Orçamento não encontrado");

  // 1. ordem de produção: devolve os insumos e cancela
  const [op] = await tx.select().from(schema.productionOrders).where(eq(schema.productionOrders.quoteId, quoteId));
  if (op && op.status !== "CANCELADO" && op.status !== "ENTREGUE") {
    await reverseMaterials(tx, op.id, userId);
    await tx.update(schema.productionOrders).set({ status: "CANCELADO", updatedAt: new Date() }).where(eq(schema.productionOrders.id, op.id));
  }

  // 2. a receber: o que não foi pago some; o pago em parte fica só com o que entrou
  await tx.update(fe).set({ status: "CANCELADO" }).where(and(eq(fe.quoteId, quoteId), eq(fe.type, "RECEBER"), eq(fe.status, "ABERTO")));
  await tx.update(fe).set({ amount: sql`${fe.paidAmount}`, status: "PAGO" }).where(and(eq(fe.quoteId, quoteId), eq(fe.type, "RECEBER"), eq(fe.status, "PARCIAL")));

  // 3. a pagar ligado ao orçamento (terceirizados; comissão só se o dinheiro for devolvido)
  const payCats = c.paid === "DEVOLVER" ? ["Serviços terceirizados", "Comissões"] : ["Serviços terceirizados"];
  await tx.update(fe).set({ status: "CANCELADO" }).where(and(eq(fe.quoteId, quoteId), eq(fe.type, "PAGAR"), eq(fe.status, "ABERTO"), inArray(fe.category, payCats)));

  // 4. devolução do que já foi pago
  const [{ paid }] = await tx
    .select({ paid: sql<string>`coalesce(sum(${fe.paidAmount}), 0)` })
    .from(fe)
    .where(and(eq(fe.quoteId, quoteId), eq(fe.type, "RECEBER"), ne(fe.status, "CANCELADO")));
  const refund = round2(Number(paid));
  if (c.paid === "DEVOLVER" && refund > 0) {
    const [exists] = await tx.select({ id: fe.id }).from(fe).where(and(eq(fe.quoteId, quoteId), eq(fe.category, "Devoluções"), ne(fe.status, "CANCELADO"))).limit(1);
    if (!exists)
      await tx.insert(fe).values({
        type: "PAGAR",
        description: `Devolução ao cliente: orçamento ${q.number}`,
        category: "Devoluções",
        amount: String(refund),
        dueDate: todayISO(),
        customerId: q.customerId,
        quoteId,
        createdById: userId,
      });
  }

  const label = { CANCELADO: "Cancelado", RECUSADO: "Recusado", RASCUNHO: "Voltou para rascunho", ENVIADO: "Voltou para enviado" }[c.status];
  const note = [`${label} em ${dateTimeBR(new Date())}.`, c.reason.trim() && `Motivo: ${c.reason.trim()}.`, refund > 0 && (c.paid === "DEVOLVER" ? `Devolver R$ ${refund.toFixed(2).replace(".", ",")} ao cliente.` : `R$ ${refund.toFixed(2).replace(".", ",")} já pago ficou com a empresa.`)]
    .filter(Boolean)
    .join(" ");
  await tx
    .update(schema.quotes)
    .set({ status: c.status, approvedAt: null, internalNotes: [q.internalNotes, note].filter(Boolean).join("\n\n"), updatedAt: new Date() })
    .where(eq(schema.quotes.id, quoteId));
  return { refund };
}

export const runCancel = (quoteId: number, userId: number | null, c: CancelChoice) => db.transaction((tx) => cancelApprovedQuoteTx(tx, quoteId, userId, c));
