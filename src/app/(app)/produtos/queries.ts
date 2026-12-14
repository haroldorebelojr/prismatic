import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { toPricingSettings } from "@/lib/settings";

export async function getSettings() {
  const [s] = await db.select().from(schema.settings).where(eq(schema.settings.id, 1));
  if (!s) throw new Error("Configurações não encontradas. Rode: npm run db:seed");
  return s;
}

export async function getPricingSettings() {
  return toPricingSettings(await getSettings());
}

export async function listActiveMaterials() {
  return db
    .select({ id: schema.materials.id, name: schema.materials.name, unit: schema.materials.unit, unitCost: schema.materials.unitCost, category: schema.materials.category, letterParts: schema.materials.letterParts })
    .from(schema.materials)
    .where(eq(schema.materials.active, true))
    .orderBy(asc(schema.materials.category), asc(schema.materials.name));
}
