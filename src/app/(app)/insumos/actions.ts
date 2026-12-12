"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { parseDecimal } from "@/lib/format";

const UNITS = ["M2", "M", "UN", "KG", "L"] as const;

export async function saveMaterial(_prev: { error?: string } | undefined, f: FormData) {
  await requireUser();
  const name = String(f.get("name") ?? "").trim();
  const category = String(f.get("category") ?? "").trim();
  const unit = String(f.get("unit") ?? "") as (typeof UNITS)[number];
  const unitCost = parseDecimal(f.get("unitCost"));
  if (!name) return { error: "Informe o nome do insumo." };
  if (!category) return { error: "Informe a categoria." };
  if (!UNITS.includes(unit)) return { error: "Unidade inválida." };
  if (unitCost == null || unitCost < 0) return { error: "Informe um custo válido." };

  const data = {
    name,
    category,
    unit,
    unitCost: String(unitCost),
    sku: String(f.get("sku") ?? "").trim() || null,
    stockQty: String(parseDecimal(f.get("stockQty")) ?? 0),
    minStockQty: String(parseDecimal(f.get("minStockQty")) ?? 0),
    active: f.get("active") === "on",
    notes: String(f.get("notes") ?? "").trim() || null,
  };
  const id = Number(f.get("id") || 0);
  if (id) await db.update(schema.materials).set(data).where(eq(schema.materials.id, id));
  else await db.insert(schema.materials).values(data);
  revalidatePath("/insumos");
  redirect("/insumos");
}

export async function deleteMaterial(f: FormData) {
  await requireUser();
  const id = Number(f.get("id"));
  const used = await db.execute(
    sql`select 1 from products where materials @> ${JSON.stringify([{ materialId: id }])}::jsonb limit 1`,
  );
  if (used.rows.length) redirect(`/insumos/${id}?erro=em-uso`);
  await db.delete(schema.materials).where(eq(schema.materials.id, id));
  revalidatePath("/insumos");
  redirect("/insumos");
}
