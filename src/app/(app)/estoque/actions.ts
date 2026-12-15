"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema } from "@/db";
import { requireRole } from "@/lib/auth";
import { parseDecimal } from "@/lib/format";
import { moveStock } from "@/lib/operations-server";

/** Entrada avulsa, saída avulsa ou ajuste pela contagem (informa o saldo contado). */
export async function addMovement(_prev: { error?: string; ok?: boolean } | undefined, f: FormData) {
  const user = await requireRole("ADMIN", "PRODUCAO");
  const materialId = Number(f.get("materialId"));
  const kind = String(f.get("kind"));
  const value = parseDecimal(f.get("quantity"));
  const note = String(f.get("note") ?? "").trim() || null;
  if (!["ENTRADA", "SAIDA", "AJUSTE"].includes(kind)) return { error: "Escolha o tipo de movimento." };
  if (value == null || value < 0) return { error: "Informe uma quantidade válida." };
  if (kind !== "AJUSTE" && value === 0) return { error: "A quantidade precisa ser maior que zero." };
  if (kind === "SAIDA" && !note) return { error: "Diga o motivo da saída (ex.: perda, amostra, uso interno)." };
  await db.transaction(async (tx) => {
    const [m] = await tx.select({ stock: schema.materials.stockQty }).from(schema.materials).where(eq(schema.materials.id, materialId));
    if (!m) throw new Error("Insumo não encontrado");
    const delta = kind === "ENTRADA" ? value : kind === "SAIDA" ? -value : value - Number(m.stock);
    if (delta === 0) return;
    await moveStock(tx, { materialId, kind: kind as "ENTRADA" | "SAIDA" | "AJUSTE", quantity: delta, note, userId: user.id });
  });
  revalidatePath(`/estoque/${materialId}`);
  revalidatePath("/estoque");
  return { ok: true };
}
