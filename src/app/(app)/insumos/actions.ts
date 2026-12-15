"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { requireRole } from "@/lib/auth";
import { parseDecimal } from "@/lib/format";
import { LETTER_PARTS } from "@/lib/calc-config";
import { moveStock } from "@/lib/operations-server";

const UNITS = ["M2", "M", "UN", "KG", "L"] as const;

export async function saveMaterial(_prev: { error?: string } | undefined, f: FormData) {
  const user = await requireRole("ADMIN", "PRODUCAO");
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
    minStockQty: String(parseDecimal(f.get("minStockQty")) ?? 0),
    active: f.get("active") === "on",
    notes: String(f.get("notes") ?? "").trim() || null,
    letterParts: f.getAll("letterParts").map(String).filter((p) => (LETTER_PARTS as string[]).includes(p)),
    supplierId: Number(f.get("supplierId") || 0) || null,
  };
  const id = Number(f.get("id") || 0);
  if (id) await db.update(schema.materials).set(data).where(eq(schema.materials.id, id));
  else {
    const initial = parseDecimal(f.get("stockQty")) ?? 0;
    await db.transaction(async (tx) => {
      const [row] = await tx.insert(schema.materials).values(data).returning({ id: schema.materials.id });
      if (initial !== 0) await moveStock(tx, { materialId: row.id, kind: "SALDO_INICIAL", quantity: initial, userId: user.id, note: "Cadastro do insumo" });
    });
  }
  revalidatePath("/insumos");
  redirect("/insumos");
}

export async function deleteMaterial(f: FormData) {
  await requireRole("ADMIN", "PRODUCAO");
  const id = Number(f.get("id"));
  const used = await db.execute(
    sql`select 1 from products where materials @> ${JSON.stringify([{ materialId: id }])}::jsonb limit 1`,
  );
  if (used.rows.length) redirect(`/insumos/${id}?erro=em-uso`);
  await db.delete(schema.materials).where(eq(schema.materials.id, id));
  revalidatePath("/insumos");
  redirect("/insumos");
}
