"use server";

import { eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { priceItem, quoteTotals } from "@/lib/pricing";
import { toPricingSettings } from "@/lib/settings";

const num = z.coerce.number().finite().min(0);
const QuotePayload = z.object({
  id: z.number().int().optional(),
  customerId: z.number().int().positive({ message: "Escolha o cliente." }),
  title: z.string().max(200).optional().default(""),
  validUntil: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")).optional(),
  deliveryDays: num.optional(),
  notes: z.string().optional().default(""),
  discount: num.default(0),
  items: z
    .array(
      z.object({
        productId: z.number().int().positive().nullable(),
        type: z.enum(schema.productType.enumValues),
        description: z.string().trim().min(1, "Todo item precisa de descrição."),
        quantity: num.refine((n) => n > 0, "Quantidade precisa ser maior que zero."),
        widthCm: num,
        heightCm: num,
        linearM: num,
        machineMinutes: num,
        laborMinutes: num,
        extraCost: num,
        marginPercent: num,
        materials: z.array(
          z.object({ materialId: z.number().int().positive(), basis: z.enum(["AREA", "LINEAR", "UNIT"]), factor: num }),
        ),
      }),
    )
    .min(1, "Adicione pelo menos um item."),
});
export type QuotePayload = z.input<typeof QuotePayload>;

export async function saveQuote(payload: QuotePayload): Promise<{ error: string } | undefined> {
  const user = await requireUser();
  const parsed = QuotePayload.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const q = parsed.data;

  // Recalcula no servidor com os custos atuais dos insumos (não confia no navegador).
  const [s] = await db.select().from(schema.settings).where(eq(schema.settings.id, 1));
  const ps = toPricingSettings(s);
  const ids = [...new Set(q.items.flatMap((i) => i.materials.map((m) => m.materialId)))];
  const mats = ids.length ? await db.select().from(schema.materials).where(inArray(schema.materials.id, ids)) : [];
  const byId = new Map(mats.map((m) => [m.id, m]));

  const priced = q.items.map((it) => {
    const result = priceItem(
      {
        ...it,
        materials: it.materials.flatMap((l) => {
          const m = byId.get(l.materialId);
          return m ? [{ ...l, name: m.name, unit: m.unit, unitCost: Number(m.unitCost) }] : [];
        }),
      },
      ps,
    );
    return { it, result };
  });
  const totals = quoteTotals(priced.map((p) => p.result), q.discount);

  const values = {
    customerId: q.customerId,
    title: q.title || null,
    validUntil: q.validUntil || null,
    deliveryDays: q.deliveryDays ?? null,
    notes: q.notes || null,
    discount: String(totals.discount),
    subtotal: String(totals.subtotal),
    total: String(totals.total),
    totalCost: String(totals.totalCost),
    updatedAt: new Date(),
  };

  const quoteId = await db.transaction(async (tx) => {
    let id = q.id;
    if (id) {
      await tx.update(schema.quotes).set(values).where(eq(schema.quotes.id, id));
      await tx.delete(schema.quoteItems).where(eq(schema.quoteItems.quoteId, id));
    } else {
      const [{ next }] = await tx.select({ next: sql<number>`coalesce(max(${schema.quotes.number}), 1000) + 1` }).from(schema.quotes);
      const [row] = await tx.insert(schema.quotes).values({ ...values, number: next, createdById: user.id }).returning({ id: schema.quotes.id });
      id = row.id;
    }
    await tx.insert(schema.quoteItems).values(
      priced.map(({ it, result }, position) => ({
        quoteId: id!,
        position,
        productId: it.productId,
        type: it.type,
        description: it.description,
        quantity: String(it.quantity),
        widthCm: String(it.widthCm),
        heightCm: String(it.heightCm),
        linearM: String(it.linearM),
        machineMinutes: String(it.machineMinutes),
        laborMinutes: String(it.laborMinutes),
        extraCost: String(it.extraCost),
        marginPercent: String(it.marginPercent),
        materials: result.materials.map((m) => ({
          materialId: m.materialId, name: m.name, unit: m.unit, basis: m.basis, factor: m.factor,
          unitCost: m.unitCost, consumption: m.consumption, cost: m.cost,
        })),
        unitCost: String(result.unitCost),
        unitPrice: String(result.unitPrice),
        totalPrice: String(result.totalPrice),
      })),
    );
    return id!;
  });

  revalidatePath("/orcamentos");
  redirect(`/orcamentos/${quoteId}`);
}

const STATUSES = schema.quoteStatus.enumValues;

export async function setQuoteStatus(f: FormData) {
  await requireUser();
  const id = Number(f.get("id"));
  const status = String(f.get("status")) as (typeof STATUSES)[number];
  if (!STATUSES.includes(status)) return;
  await db
    .update(schema.quotes)
    .set({ status, approvedAt: status === "APROVADO" ? new Date() : null, updatedAt: new Date() })
    .where(eq(schema.quotes.id, id));
  revalidatePath(`/orcamentos/${id}`);
  revalidatePath("/orcamentos");
}

export async function duplicateQuote(f: FormData) {
  const user = await requireUser();
  const id = Number(f.get("id"));
  const newId = await db.transaction(async (tx) => {
    const [q] = await tx.select().from(schema.quotes).where(eq(schema.quotes.id, id));
    if (!q) throw new Error("Orçamento não encontrado");
    const items = await tx.select().from(schema.quoteItems).where(eq(schema.quoteItems.quoteId, id));
    const [{ next }] = await tx.select({ next: sql<number>`coalesce(max(${schema.quotes.number}), 1000) + 1` }).from(schema.quotes);
    const { id: _old, createdAt: _c, approvedAt: _a, ...rest } = q;
    const [row] = await tx
      .insert(schema.quotes)
      .values({ ...rest, number: next, status: "RASCUNHO", title: `${q.title ?? ""} (cópia)`.trim(), createdById: user.id, updatedAt: new Date() })
      .returning({ id: schema.quotes.id });
    if (items.length) await tx.insert(schema.quoteItems).values(items.map(({ id: _i, ...it }) => ({ ...it, quoteId: row.id })));
    return row.id;
  });
  revalidatePath("/orcamentos");
  redirect(`/orcamentos/${newId}/editar`);
}

export async function deleteQuote(f: FormData) {
  await requireUser();
  await db.delete(schema.quotes).where(eq(schema.quotes.id, Number(f.get("id"))));
  revalidatePath("/orcamentos");
  redirect("/orcamentos");
}
