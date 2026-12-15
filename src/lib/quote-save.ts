/** Gravação de orçamento (usada pela tela e pelo agente de orçamento). Recalcula tudo no servidor. */
import "server-only";
import { eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { priceItem, quoteTotals } from "@/lib/pricing";
import { toPricingSettings } from "@/lib/settings";
import { getCalcConfigs } from "@/lib/calc-config-server";
import { deriveCalcItem, type CalcContext } from "@/lib/item-calc";

const num = z.coerce.number().finite().min(0);
const idOrNull = z.number().int().positive().nullable();
const Calc = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("LETRA_CAIXA"),
    input: z.object({
      text: z.string().max(500),
      letterCount: num,
      heightCm: num,
      fontIndex: z.number().int().min(0),
      depthCm: num,
      lighting: z.enum(["FRONTAL", "BACKLIGHT", "FRONTAL_LATERAL", "SEM_LUZ"]),
      frontMaterialId: idOrNull,
      backMaterialId: idOrNull,
      sideMaterialId: idOrNull,
      paintSide: z.boolean(),
      fabrication: z.enum(["LASER", "IMPRESSAO_3D"]).default("LASER"),
    }),
  }),
  z.object({
    kind: z.literal("INSTALACAO"),
    input: z.object({
      distanceKm: num,
      heightM: num,
      positionIndex: z.number().int().min(0),
      surfaceIndex: z.number().int().min(0),
      pieces: num,
      areaM2: num,
      risk: z.enum(["BAIXO", "MEDIO", "ALTO", "CRITICO"]),
      schedule: z.enum(["COMERCIAL", "NOTURNO", "DOMINGO"]),
      team: num,
      equipmentIndex: z.number().int().min(0),
      equipmentDays: num,
      electricalM: num,
      fees: num,
    }),
  }),
  ...extraCalcs(),
]);
function extraCalcs() {
  return [
  z.object({
    kind: z.literal("LOCACAO"),
    input: z.object({ equipment: z.string().max(200), dailyPrice: num, days: num, setupPrice: num, dailyCost: num, setupCost: num, deposit: num }),
  }),
  z.object({ kind: z.literal("TERCEIRIZADO"), input: z.object({ service: z.string().max(200), supplierId: idOrNull, cost: num }) }),
  z.object({ kind: z.literal("CORTE_TERCEIROS"), input: z.object({ cutMeters: num, setupMinutes: num, ownMaterialId: idOrNull, widthCm: num, heightCm: num }) }),
] as const;
}
const QuotePayload = z.object({
  id: z.number().int().optional(),
  customerId: z.number().int().positive({ message: "Escolha o cliente." }),
  title: z.string().max(200).optional().default(""),
  validUntil: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")).optional(),
  deliveryDays: num.optional(),
  notes: z.string().optional().default(""),
  discount: num.default(0),
  partnerId: z.number().int().positive().nullable().optional(),
  partnerCommissionPercent: num.max(50).optional(),
  internalNotes: z.string().optional(),
  items: z
    .array(
      z.object({
        /** item já gravado de onde este veio (usado para o operador, ver quote-limited-server) */
        sourceItemId: z.number().int().positive().optional(),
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
        passThroughCost: num.default(0),
        passThroughMarginPercent: num.default(0),
        calc: Calc.nullable().default(null),
        materials: z.array(
          z.object({ materialId: z.number().int().positive(), basis: z.enum(["AREA", "LINEAR", "UNIT"]), factor: num }),
        ),
      }),
    )
    .min(1, "Adicione pelo menos um item."),
});
export type QuotePayload = z.input<typeof QuotePayload>;

type Item = z.output<typeof QuotePayload>["items"][number];

/** Calcula os itens no servidor, com os custos e configurações atuais. */
async function priceQuoteItems(input: Item[], partnerCommissionPercent: number) {
  // Recalcula no servidor com os custos atuais dos insumos (não confia no navegador).
  const [s] = await db.select().from(schema.settings).where(eq(schema.settings.id, 1));
  const ps = { ...toPricingSettings(s), partnerCommissionPercent };
  // Itens de calculadora são refeitos aqui com as configurações atuais.
  const calcConfig = await getCalcConfigs();
  const activeMats = await db.select().from(schema.materials).where(eq(schema.materials.active, true));
  const ctx: CalcContext = {
    letter: calcConfig.letter,
    install: calcConfig.install,
    materials: new Map(activeMats.map((m) => [m.id, { id: m.id, name: m.name, unit: m.unit, unitCost: Number(m.unitCost) }])),
    laborHourCost: ps.laborHourCost,
  };
  const items = input.map((it) => {
    if (!it.calc) return { it: { ...it, passThroughCost: 0, passThroughMarginPercent: 0 }, derived: null };
    const d = deriveCalcItem(it.calc, ctx);
    return {
      derived: d,
      it: {
        ...it,
        type: it.calc.kind,
        productId: null,
        widthCm: 0,
        heightCm: 0,
        linearM: 0,
        materials: d.materials.map((m) => ({ materialId: m.materialId, basis: m.basis, factor: m.factor })),
        machineMinutes: d.machineMinutes,
        laborMinutes: d.laborMinutes,
        extraCost: d.extraCost,
        passThroughCost: d.passThroughCost,
        passThroughMarginPercent: d.passThroughMarginPercent,
        fixedUnitPrice: d.fixedUnitPrice ?? 0,
      },
    };
  });

  const ids = [...new Set(items.flatMap(({ it }) => it.materials.map((m) => m.materialId)))];
  const mats = ids.length ? await db.select().from(schema.materials).where(inArray(schema.materials.id, ids)) : [];
  const byId = new Map(mats.map((m) => [m.id, m]));

  return items.map(({ it, derived }) => {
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
    return { it, derived, result };
  });
}

/** Prévia de preço: como na gravação, mas aceita item ainda sem descrição ou quantidade. */
export async function previewItems(payload: QuotePayload) {
  const parsed = QuotePayload.shape.items.safeParse(payload.items.map((it) => ({ ...it, description: it.description.trim() || "—", quantity: Number(it.quantity) > 0 ? it.quantity : 1 })));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const priced = await priceQuoteItems(parsed.data, payload.partnerId ? Number(payload.partnerCommissionPercent ?? 0) : 0);
  return {
    items: priced.map((p, i) => (Number(payload.items[i].quantity) > 0 ? p : { ...p, result: { ...p.result, totalPrice: 0, totalCost: 0 } })),
  };
}

export async function persistQuote(
  payload: QuotePayload,
  userId: number,
  /** limites do operador de orçamento: desconto máximo (% do subtotal) */
  opts: { maxDiscountPercent?: number } = {},
): Promise<{ error: string } | { id: number }> {
  const parsed = QuotePayload.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const q = parsed.data;

  const priced = await priceQuoteItems(q.items, q.partnerId ? (q.partnerCommissionPercent ?? 0) : 0);
  const totals = quoteTotals(priced.map((p) => p.result), q.discount);
  if (opts.maxDiscountPercent != null && totals.discount > (totals.subtotal * opts.maxDiscountPercent) / 100 + 0.005)
    return { error: `Seu perfil pode dar até ${String(opts.maxDiscountPercent).replace(".", ",")}% de desconto. Peça a um gestor para dar mais.` };

  const values = {
    customerId: q.customerId,
    title: q.title || null,
    validUntil: q.validUntil || null,
    deliveryDays: q.deliveryDays ?? null,
    notes: q.notes || null,
    partnerId: q.partnerId ?? null,
    partnerCommissionPercent: String(q.partnerId ? (q.partnerCommissionPercent ?? 0) : 0),
    internalNotes: q.internalNotes || null,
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
      const [row] = await tx.insert(schema.quotes).values({ ...values, number: next, createdById: userId }).returning({ id: schema.quotes.id });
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
        passThroughCost: String(it.passThroughCost),
        passThroughMarginPercent: String(it.passThroughMarginPercent),
        calc: it.calc,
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

  return { id: quoteId };
}
