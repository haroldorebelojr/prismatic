import "server-only";
import { randomBytes } from "node:crypto";
import { and, eq, ne, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { dateBR, money } from "./format";
import { createOutsourcedPayables, createQuoteReceivables } from "./finance-server";
import { createProductionOrderFromQuote, type Tx } from "./operations-server";
import { fillTemplate, greetingName } from "./quote-email";

/** Token do link público do orçamento (criado uma vez). */
export async function ensurePublicToken(quoteId: number) {
  const [q] = await db.select({ token: schema.quotes.publicToken }).from(schema.quotes).where(eq(schema.quotes.id, quoteId));
  if (!q) throw new Error("Orçamento não encontrado");
  if (q.token) return q.token;
  const token = randomBytes(24).toString("base64url");
  await db.update(schema.quotes).set({ publicToken: token }).where(eq(schema.quotes.id, quoteId));
  return token;
}

export const publicQuotePath = (token: string) => `/o/${token}`;

/** Rascunho do e-mail com o modelo de Configurações. */
export async function quoteEmailDraft(quoteId: number, baseUrl: string) {
  const token = await ensurePublicToken(quoteId);
  const [row] = await db
    .select({ q: schema.quotes, c: schema.customers })
    .from(schema.quotes)
    .innerJoin(schema.customers, eq(schema.customers.id, schema.quotes.customerId))
    .where(eq(schema.quotes.id, quoteId));
  const [s] = await db.select().from(schema.settings);
  const { q, c } = row;
  const link = `${baseUrl}${publicQuotePath(token)}`;
  const vars = {
    cliente: greetingName(c.name, c.contactName),
    numero: q.number,
    titulo: q.title || "seu projeto",
    total: money(q.total),
    validade: q.validUntil ? dateBR(q.validUntil) : "—",
    prazo: q.deliveryDays ? `${q.deliveryDays} dias úteis` : "a combinar",
    link,
    empresa: s?.companyName ?? "",
  };
  return {
    to: c.email ?? "",
    subject: fillTemplate(s?.quoteEmailSubject ?? "Orçamento {numero} - {empresa}", vars),
    body: fillTemplate(s?.quoteEmailBody ?? "{link}", vars),
    link,
    replyTo: s?.companyEmail ?? null,
    customerName: c.name,
  };
}

/** Aprovação (pelo sistema ou pelo cliente no link): OP, contas a receber e terceirizados. */
export async function approveQuoteTx(tx: Tx, quoteId: number, userId: number | null) {
  await tx.update(schema.quotes).set({ status: "APROVADO", approvedAt: new Date(), updatedAt: new Date() }).where(eq(schema.quotes.id, quoteId));
  const opId = await createProductionOrderFromQuote(tx, quoteId);
  // aprovado de novo depois de cancelado: a OP volta para a fila
  await tx
    .update(schema.productionOrders)
    .set({ status: "AGUARDANDO", updatedAt: new Date() })
    .where(and(eq(schema.productionOrders.id, opId), eq(schema.productionOrders.status, "CANCELADO")));
  await createQuoteReceivables(tx, quoteId, userId);
  await settleReapproval(tx, quoteId, userId);
  await createOutsourcedPayables(tx, quoteId, userId);
}

/** Reaprovado depois de cancelado: devolução ainda não feita some e o que falta receber volta a ser cobrado. */
async function settleReapproval(tx: Tx, quoteId: number, userId: number | null) {
  const fe = schema.financialEntries;
  await tx.update(fe).set({ status: "CANCELADO" }).where(and(eq(fe.quoteId, quoteId), eq(fe.category, "Devoluções"), eq(fe.status, "ABERTO")));
  // comissão dos pagamentos que continuam valendo volta a ser devida
  await tx
    .update(fe)
    .set({ status: "ABERTO" })
    .where(and(eq(fe.quoteId, quoteId), eq(fe.category, "Comissões"), eq(fe.status, "CANCELADO"), eq(fe.paidAmount, "0"), sql`${fe.sourcePaymentId} in (select id from financial_payments)`));
  const [q] = await tx.select().from(schema.quotes).where(eq(schema.quotes.id, quoteId));
  const [{ billed }] = await tx
    .select({ billed: sql<string>`coalesce(sum(${fe.amount}), 0)` })
    .from(fe)
    .where(and(eq(fe.quoteId, quoteId), eq(fe.type, "RECEBER"), ne(fe.status, "CANCELADO")));
  const missing = Math.round((Number(q.total) - Number(billed)) * 100) / 100;
  if (missing <= 0.01 || Number(billed) === 0) return;
  const [op] = await tx.select({ due: schema.productionOrders.dueDate }).from(schema.productionOrders).where(eq(schema.productionOrders.quoteId, quoteId));
  await tx.insert(fe).values({
    type: "RECEBER",
    description: `Orçamento ${q.number}: saldo (reaprovado)`,
    category: "Vendas",
    amount: String(missing),
    dueDate: op?.due ?? new Date().toISOString().slice(0, 10),
    customerId: q.customerId,
    quoteId,
    createdById: userId,
  });
}
