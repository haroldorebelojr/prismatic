/** Lado do banco das regras do operador de orçamento (ver quote-limited.ts). */
import "server-only";
import { eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { canSeeQuote, type Role } from "@/lib/permissions";
import type { ProductRow } from "@/lib/quote-build";
import { trustedCosts, type StoredItem } from "@/lib/quote-limited";
import type { QuotePayload } from "@/lib/quote-save";

/**
 * Troca tudo que é custo, tempo, margem e comissão do pedido do operador pelos valores do servidor.
 * Também confere se ele pode mexer no orçamento.
 */
export async function trustedPayload(user: { id: number; role: Role }, payload: QuotePayload): Promise<{ error: string } | { payload: QuotePayload; maxDiscountPercent: number }> {
  const [s] = await db.select().from(schema.settings).where(eq(schema.settings.id, 1));
  let current: typeof schema.quotes.$inferSelect | undefined;
  const stored = new Map<number, StoredItem>();
  if (payload.id) {
    [current] = await db.select().from(schema.quotes).where(eq(schema.quotes.id, payload.id));
    if (!current || !canSeeQuote(user, current)) return { error: "Orçamento não encontrado." };
    if (["APROVADO", "CANCELADO"].includes(current.status)) return { error: "Orçamento aprovado ou cancelado só pode ser alterado por um gestor." };
    const rows = await db.select().from(schema.quoteItems).where(eq(schema.quoteItems.quoteId, current.id));
    for (const r of rows)
      stored.set(r.id, {
        productId: r.productId,
        calcKind: r.calc?.kind ?? null,
        type: r.type,
        widthCm: Number(r.widthCm),
        heightCm: Number(r.heightCm),
        linearM: Number(r.linearM),
        machineMinutes: Number(r.machineMinutes),
        laborMinutes: Number(r.laborMinutes),
        extraCost: Number(r.extraCost),
        marginPercent: Number(r.marginPercent),
        materials: r.materials.map((m) => ({ materialId: m.materialId, basis: m.basis, factor: m.factor })),
      });
  }

  let partnerPct = 0;
  if (payload.partnerId) {
    if (current && current.partnerId === payload.partnerId) partnerPct = Number(current.partnerCommissionPercent);
    else {
      const [p] = await db.select({ pct: schema.partners.commissionPercent }).from(schema.partners).where(eq(schema.partners.id, payload.partnerId));
      partnerPct = Number(p?.pct ?? 0);
    }
  }

  const ids = [...new Set(payload.items.flatMap((i) => (i.productId ? [Number(i.productId)] : [])))];
  const products = ids.length ? await db.select().from(schema.products).where(inArray(schema.products.id, ids)) : [];
  const prodById = new Map(products.map((p) => [p.id, p as ProductRow & { active: boolean }]));

  const items: QuotePayload["items"] = [];
  for (const it of payload.items) {
    const src = it.sourceItemId ? stored.get(it.sourceItemId) : undefined;
    if (it.sourceItemId && !src) return { error: "Este orçamento mudou depois que você abriu a página. Recarregue e tente de novo." };
    const product = it.productId ? prodById.get(Number(it.productId)) : undefined;
    const costs = trustedCosts(
      { productId: it.productId, calcKind: it.calc?.kind ?? null, widthCm: Number(it.widthCm) || 0, heightCm: Number(it.heightCm) || 0, linearM: Number(it.linearM) || 0 },
      src,
      product,
      Number(s.marginPercent),
    );
    items.push({ ...it, ...costs, type: costs.type as QuotePayload["items"][number]["type"], passThroughCost: 0, passThroughMarginPercent: 0 });
  }
  return { payload: { ...payload, partnerCommissionPercent: partnerPct, items }, maxDiscountPercent: Number(s.operatorMaxDiscountPercent) };
}
