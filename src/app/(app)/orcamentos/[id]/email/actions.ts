"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema } from "@/db";
import { requireRole } from "@/lib/auth";
import { canSeeQuote, type Role } from "@/lib/permissions";
import { mailConfigured, sendMail } from "@/lib/mail";
import { textToHtml, validEmail } from "@/lib/quote-email";

/** Operador de orçamento só envia os orçamentos que ele criou. */
async function ownsQuote(user: { id: number; role: Role }, quoteId: number) {
  const [q] = await db.select({ createdById: schema.quotes.createdById }).from(schema.quotes).where(eq(schema.quotes.id, quoteId));
  return !!q && canSeeQuote(user, q);
}

async function markSent(quoteId: number) {
  const [q] = await db.select({ status: schema.quotes.status }).from(schema.quotes).where(eq(schema.quotes.id, quoteId));
  await db
    .update(schema.quotes)
    .set({ sentAt: new Date(), ...(q?.status === "RASCUNHO" ? { status: "ENVIADO" as const } : {}), updatedAt: new Date() })
    .where(eq(schema.quotes.id, quoteId));
  revalidatePath(`/orcamentos/${quoteId}`);
  revalidatePath("/orcamentos");
}

export type SendState = { error?: string; sent?: boolean } | undefined;

export async function sendQuoteEmail(_prev: SendState, f: FormData): Promise<SendState> {
  const user = await requireRole("ADMIN", "VENDAS");
  const quoteId = Number(f.get("quoteId"));
  if (!(await ownsQuote(user, quoteId))) return { error: "Orçamento não encontrado." };
  const to = String(f.get("to") ?? "").split(/[;,]/).map((s) => s.trim()).filter(Boolean);
  const subject = String(f.get("subject") ?? "").trim();
  const body = String(f.get("body") ?? "").replace(/\r\n?/g, "\n");
  const link = String(f.get("link") ?? "");
  if (!to.length || !to.every(validEmail)) return { error: "Confira o e-mail do cliente." };
  if (!subject) return { error: "Escreva o assunto." };
  if (!mailConfigured()) return { error: "O envio direto não está configurado no servidor. Use “Abrir no Gmail”." };
  const [s] = await db.select({ replyTo: schema.settings.companyEmail }).from(schema.settings);
  try {
    await sendMail({ to: to.join(", "), subject, text: body, html: textToHtml(body, link), replyTo: s?.replyTo });
  } catch (e) {
    console.error("Falha no envio do orçamento", e);
    return { error: `O servidor de e-mail recusou o envio: ${e instanceof Error ? e.message : "erro desconhecido"}` };
  }
  await markSent(quoteId);
  return { sent: true };
}

/** Quando o usuário mandou pelo próprio Gmail/cliente de e-mail. */
export async function markQuoteSent(f: FormData) {
  const user = await requireRole("ADMIN", "VENDAS");
  const quoteId = Number(f.get("quoteId"));
  if (await ownsQuote(user, quoteId)) await markSent(quoteId);
}
