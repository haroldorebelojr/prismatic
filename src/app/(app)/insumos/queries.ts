import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";

export async function listCategories() {
  const rows = await db.selectDistinct({ c: schema.materials.category }).from(schema.materials).orderBy(schema.materials.category);
  return rows.map((r) => r.c);
}

export async function listSupplierOptions() {
  return db.select({ id: schema.suppliers.id, name: schema.suppliers.name }).from(schema.suppliers).where(eq(schema.suppliers.active, true)).orderBy(asc(schema.suppliers.name));
}
