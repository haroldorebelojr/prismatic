import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getCalcConfigs } from "@/lib/calc-config-server";
import type { ProductRow } from "@/lib/quote-build";
import { getPricingSettings, listActiveMaterials } from "../produtos/queries";

export async function loadEditorData() {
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
  return { customers, products: products as (ProductRow & { description: string | null })[], materials, settings, calcConfig, partners, suppliers };
}
