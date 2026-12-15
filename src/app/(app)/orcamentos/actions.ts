"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { requireRole } from "@/lib/auth";
import { canSeeQuote } from "@/lib/permissions";
import { cancelQuoteReceivables } from "@/lib/finance-server";
import { approveQuoteTx } from "@/lib/quote-share";
import { persistQuote, type QuotePayload } from "@/lib/quote-save";

export type { QuotePayload } from "@/lib/quote-save";

export async function saveQuote(payload: QuotePayload): Promise<{ error: string } | undefined> {
  const user = await requireRole("ADMIN", "VENDAS");
  let opts = {};
  if (user.role === "VENDAS") {
    if (payload.id) {
      const [cur] = await db.select().from(schema.quotes).where(eq(schema.quotes.id, payload.id));
      if (!cur || !canSeeQuote(user, cur)) return { error: "Orçamento não encontrado." };
      if (["APROVADO", "CANCELADO"].includes(cur.status)) return { error: "Orçamento aprovado ou cancelado só pode ser alterado por um gestor." };
    }
    const [s] = await db.select().from(schema.settings);
    const minMargin = Number(s.marginPercent);
    // operador não mexe em margem nem na comissão do parceiro
    let partnerPct = 0;
    if (payload.partnerId) {
      const [p] = await db.select({ pct: schema.partners.commissionPercent }).from(schema.partners).where(eq(schema.partners.id, payload.partnerId));
      partnerPct = Number(p?.pct ?? 0);
    }
    payload = {
      ...payload,
      partnerCommissionPercent: partnerPct,
      items: payload.items.map((it) => ({ ...it, marginPercent: Math.max(Number(it.marginPercent) || 0, minMargin) })),
    };
    opts = { maxDiscountPercent: Number(s.operatorMaxDiscountPercent) };
  }
  const r = await persistQuote(payload, user.id, opts);
  if ("error" in r) return r;
  const quoteId = r.id;
  revalidatePath("/orcamentos");
  redirect(`/orcamentos/${quoteId}`);
}

const STATUSES = schema.quoteStatus.enumValues;

export async function setQuoteStatus(f: FormData) {
  const user = await requireRole("ADMIN", "VENDAS");
  const id = Number(f.get("id"));
  const status = String(f.get("status")) as (typeof STATUSES)[number];
  if (!STATUSES.includes(status)) return;
  // tirar um orçamento aprovado mexe na produção e no financeiro: confirma numa tela própria
  const [cur] = await db.select({ status: schema.quotes.status, createdById: schema.quotes.createdById }).from(schema.quotes).where(eq(schema.quotes.id, id));
  if (!cur || !canSeeQuote(user, cur)) return;
  if (user.role === "VENDAS" && (cur.status === "APROVADO" || cur.status === "CANCELADO")) return;
  if (cur?.status === "APROVADO" && status !== "APROVADO") redirect(`/orcamentos/${id}/cancelar?status=${status}`);
  await db.transaction(async (tx) => {
    // aprovado vira ordem de produção (uma só por orçamento), contas a receber e a pagar
    if (status === "APROVADO") {
      await approveQuoteTx(tx, id, user.id);
    } else {
      await tx
        .update(schema.quotes)
        .set({ status, approvedAt: null, ...(status === "ENVIADO" ? { sentAt: new Date() } : {}), updatedAt: new Date() })
        .where(eq(schema.quotes.id, id));
      await cancelQuoteReceivables(tx, id);
    }
  });
  revalidatePath("/producao");
  revalidatePath("/financeiro");
  revalidatePath(`/orcamentos/${id}`);
  revalidatePath("/orcamentos");
}

export async function duplicateQuote(f: FormData) {
  const user = await requireRole("ADMIN", "VENDAS");
  const id = Number(f.get("id"));
  const [own] = await db.select({ createdById: schema.quotes.createdById }).from(schema.quotes).where(eq(schema.quotes.id, id));
  if (!own || !canSeeQuote(user, own)) return;
  const newId = await db.transaction(async (tx) => {
    const [q] = await tx.select().from(schema.quotes).where(eq(schema.quotes.id, id));
    if (!q) throw new Error("Orçamento não encontrado");
    const items = await tx.select().from(schema.quoteItems).where(eq(schema.quoteItems.quoteId, id));
    const [{ next }] = await tx.select({ next: sql<number>`coalesce(max(${schema.quotes.number}), 1000) + 1` }).from(schema.quotes);
    const { id: _old, createdAt: _c, approvedAt: _a, ...rest } = q;
    const [row] = await tx
      .insert(schema.quotes)
      .values({ ...rest, publicToken: null, sentAt: null, number: next, status: "RASCUNHO", title: `${q.title ?? ""} (cópia)`.trim(), createdById: user.id, updatedAt: new Date() })
      .returning({ id: schema.quotes.id });
    if (items.length) await tx.insert(schema.quoteItems).values(items.map(({ id: _i, ...it }) => ({ ...it, quoteId: row.id })));
    return row.id;
  });
  revalidatePath("/orcamentos");
  redirect(`/orcamentos/${newId}/editar`);
}

export async function deleteQuote(f: FormData) {
  await requireRole("ADMIN");
  await db.delete(schema.quotes).where(eq(schema.quotes.id, Number(f.get("id"))));
  revalidatePath("/orcamentos");
  redirect("/orcamentos");
}
