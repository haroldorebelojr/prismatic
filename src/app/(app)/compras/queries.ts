import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";

export async function purchaseFormData() {
  const [suppliers, materials] = await Promise.all([
    db.select({ id: schema.suppliers.id, name: schema.suppliers.name }).from(schema.suppliers).where(eq(schema.suppliers.active, true)).orderBy(asc(schema.suppliers.name)),
    db
      .select({ id: schema.materials.id, name: schema.materials.name, unit: schema.materials.unit, unitCost: schema.materials.unitCost, category: schema.materials.category, supplierId: schema.materials.supplierId })
      .from(schema.materials)
      .where(eq(schema.materials.active, true))
      .orderBy(asc(schema.materials.category), asc(schema.materials.name)),
  ]);
  return { suppliers, materials };
}
