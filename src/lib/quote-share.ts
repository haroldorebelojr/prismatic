import "server-only";
import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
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
  await createProductionOrderFromQuote(tx, quoteId);
  await createQuoteReceivables(tx, quoteId, userId);
  await createOutsourcedPayables(tx, quoteId, userId);
}
