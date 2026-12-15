import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getCalcConfigs } from "@/lib/calc-config-server";
import type { ProductRow } from "@/lib/quote-build";
import { redactCalcConfig } from "@/lib/quote-limited";
import { getPricingSettings, listActiveMaterials } from "../produtos/queries";

/** `limited`: operador de orçamento. Custos, tempos, margens e comissões nem saem do servidor. */
export async function loadEditorData(limited: boolean) {
  const [customers, products, materials, settings, calcConfig, partners, suppliers] = await Promise.all([
    db.select({ id: schema.customers.id, name: schema.customers.name }).from(schema.customers).orderBy(asc(schema.customers.name)),
    db.select().from(schema.products).where(eq(schema.products.active, true)).orderBy(asc(schema.products.name)),
    listActiveMaterials(),
    getPricingSettings(),
    getCalcConfigs(),
    db
      .select({ id: schema.partners.id, name: schema.partners.name, kind: schema.partners.kind, commissionPercent: schema.partners.commissionPercent })
      .from(schema.partners)
      .where(eq(schema.partners.active, true))
      .orderBy(asc(schema.partners.name)),
    db.select({ id: schema.suppliers.id, name: schema.suppliers.name }).from(schema.suppliers).orderBy(asc(schema.suppliers.name)),
  ]);
  const rows = products as (ProductRow & { description: string | null })[];
  if (!limited) return { customers, products: rows, materials, settings, calcConfig, partners, suppliers };
  return {
    customers,
    products: rows.map((p) => ({
      id: p.id, name: p.name, type: p.type, description: p.description, materials: [], marginPercent: null,
      machineMinutesFixed: "0", machineMinutesPerM2: "0", machineMinutesPerM: "0", laborMinutesFixed: "0", laborMinutesPerM2: "0", laborMinutesPerM: "0",
    })),
    materials: materials.map((m) => ({ ...m, unitCost: "0" })),
    settings: { machineHourCost: 0, laborHourCost: 0, wastePercent: 0, taxPercent: 0, commissionPercent: 0, marginPercent: 0 },
    calcConfig: redactCalcConfig(calcConfig),
    partners: partners.map((p) => ({ ...p, commissionPercent: "0" })),
    suppliers,
  };
}
