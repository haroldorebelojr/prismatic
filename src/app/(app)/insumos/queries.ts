import { db, schema } from "@/db";

export async function listCategories() {
  const rows = await db.selectDistinct({ c: schema.materials.category }).from(schema.materials).orderBy(schema.materials.category);
  return rows.map((r) => r.c);
}
