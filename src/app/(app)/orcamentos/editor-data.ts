import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getCalcConfigs } from "@/lib/calc-config-server";
import type { ProductRow } from "@/lib/quote-build";
import { getPricingSettings, listActiveMaterials } from "../produtos/queries";

export async function loadEditorData() {
  const [customers, products, materials, settings, calcConfig] = await Promise.all([
    db.select({ id: schema.customers.id, name: schema.customers.name }).from(schema.customers).orderBy(asc(schema.customers.name)),
    db.select().from(schema.products).where(eq(schema.products.active, true)).orderBy(asc(schema.products.name)),
    listActiveMaterials(),
    getPricingSettings(),
    getCalcConfigs(),
  ]);
  return { customers, products: products as (ProductRow & { description: string | null })[], materials, settings, calcConfig };
}
