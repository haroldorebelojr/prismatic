"use server";

import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireRole } from "@/lib/auth";
import { parseDecimal } from "@/lib/format";
import { nextNumber, purchaseTotal, receivePurchase } from "@/lib/operations-server";
import { syncPurchasePayable } from "@/lib/finance-server";

const Purchase = z.object({
  id: z.number().int().positive().optional(),
  supplierId: z.number().int().positive({ message: "Escolha o fornecedor." }),
  expectedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  freight: z.number().finite().min(0),
  notes: z.string().max(2000).nullable(),
  items: z
    .array(z.object({ materialId: z.number().int().positive(), quantity: z.number().finite().positive(), unitCost: z.number().finite().min(0) }))
    .min(1, "Adicione ao menos um insumo."),
});

export async function savePurchase(value: unknown): Promise<{ error?: string } | undefined> {
  const user = await requireRole("ADMIN");
  const parsed = Purchase.safeParse(value);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const p = parsed.data;
  const id = await db.transaction(async (tx) => {
    let poId = p.id;
    const data = { supplierId: p.supplierId, expectedDate: p.expectedDate, freight: String(p.freight), notes: p.notes, updatedAt: new Date() };
    if (poId) {
      const [cur] = await tx.select({ status: schema.purchaseOrders.status }).from(schema.purchaseOrders).where(eq(schema.purchaseOrders.id, poId));
      if (cur?.status !== "RASCUNHO") throw new Error("Só rascunhos podem ser editados.");
      await tx.update(schema.purchaseOrders).set(data).where(eq(schema.purchaseOrders.id, poId));
      await tx.delete(schema.purchaseOrderItems).where(eq(schema.purchaseOrderItems.purchaseOrderId, poId));
    } else {
      const number = await nextNumber(tx, "purchase_orders", 100);
      const [row] = await tx.insert(schema.purchaseOrders).values({ ...data, number, createdById: user.id }).returning({ id: schema.purchaseOrders.id });
      poId = row.id;
    }
    await tx.insert(schema.purchaseOrderItems).values(
      p.items.map((i) => ({ purchaseOrderId: poId!, materialId: i.materialId, quantity: String(i.quantity), unitCost: String(i.unitCost) })),
    );
    const total = (await purchaseTotal(tx, poId)) + p.freight;
    await tx.update(schema.purchaseOrders).set({ total: String(total) }).where(eq(schema.purchaseOrders.id, poId));
    return poId;
  });
  revalidatePath("/compras");
  redirect(`/compras/${id}`);
}

export async function setPurchaseStatus(f: FormData) {
  const user = await requireRole("ADMIN");
  const id = Number(f.get("id"));
  const status = String(f.get("status"));
  const [po] = await db.select({ status: schema.purchaseOrders.status }).from(schema.purchaseOrders).where(eq(schema.purchaseOrders.id, id));
  if (!po) return;
  const allowed: Record<string, string[]> = { RASCUNHO: ["ENVIADO", "CANCELADO"], ENVIADO: ["RASCUNHO", "CANCELADO"], PARCIAL: ["RECEBIDO"] };
  if (!allowed[po.status]?.includes(status)) return;
  await db.transaction(async (tx) => {
    await tx
      .update(schema.purchaseOrders)
      .set({
        status: status as "ENVIADO",
        sentAt: status === "ENVIADO" ? new Date() : undefined,
        receivedAt: status === "RECEBIDO" ? new Date() : undefined,
        updatedAt: new Date(),
      })
      .where(eq(schema.purchaseOrders.id, id));
    await syncPurchasePayable(tx, id, user.id);
  });
  revalidatePath("/financeiro");
  revalidatePath(`/compras/${id}`);
  revalidatePath("/compras");
  revalidatePath("/estoque");
}

export async function deletePurchase(f: FormData) {
  await requireRole("ADMIN");
  const id = Number(f.get("id"));
  await db.delete(schema.purchaseOrders).where(and(eq(schema.purchaseOrders.id, id), eq(schema.purchaseOrders.status, "RASCUNHO")));
  revalidatePath("/compras");
  redirect("/compras");
}

export async function receiveItems(_prev: { error?: string } | undefined, f: FormData) {
  const user = await requireRole("ADMIN");
  const id = Number(f.get("id"));
  const lines = [...f.keys()]
    .filter((k) => k.startsWith("qty_"))
    .map((k) => {
      const itemId = Number(k.slice(4));
      return { itemId, quantity: parseDecimal(f.get(k)) ?? 0, unitCost: parseDecimal(f.get(`cost_${itemId}`)) ?? undefined };
    })
    .filter((l) => l.quantity > 0);
  if (!lines.length) return { error: "Informe quanto chegou de ao menos um item." };
  try {
    await db.transaction(async (tx) => {
      await receivePurchase(tx, id, lines, user.id);
      await syncPurchasePayable(tx, id, user.id);
    });
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath(`/compras/${id}`);
  revalidatePath("/compras");
  revalidatePath("/estoque");
  redirect(`/compras/${id}`);
}

/** Cria rascunhos de pedido a partir da sugestão, um por fornecedor. */
export async function createFromSuggestion(_prev: { error?: string } | undefined, f: FormData) {
  const user = await requireRole("ADMIN");
  const picked = f.getAll("pick").map(Number);
  if (!picked.length) return { error: "Marque ao menos um insumo." };
  const mats = await db.select().from(schema.materials).where(inArray(schema.materials.id, picked));
  const groups = new Map<number, { materialId: number; quantity: number; unitCost: number }[]>();
  for (const m of mats) {
    const supplierId = Number(f.get(`sup_${m.id}`) || 0);
    const quantity = parseDecimal(f.get(`qty_${m.id}`)) ?? 0;
    if (!supplierId) return { error: `Escolha o fornecedor de “${m.name}”.` };
    if (!(quantity > 0)) continue;
    const list = groups.get(supplierId) ?? [];
    list.push({ materialId: m.id, quantity, unitCost: Number(m.unitCost) });
    groups.set(supplierId, list);
  }
  if (!groups.size) return { error: "As quantidades marcadas estão zeradas." };
  await db.transaction(async (tx) => {
    for (const [supplierId, items] of groups) {
      const number = await nextNumber(tx, "purchase_orders", 100);
      const [po] = await tx.insert(schema.purchaseOrders).values({ number, supplierId, createdById: user.id, notes: "Criado pela sugestão de compra" }).returning({ id: schema.purchaseOrders.id });
      await tx.insert(schema.purchaseOrderItems).values(items.map((i) => ({ purchaseOrderId: po.id, materialId: i.materialId, quantity: String(i.quantity), unitCost: String(i.unitCost) })));
      await tx.update(schema.purchaseOrders).set({ total: String(await purchaseTotal(tx, po.id)) }).where(eq(schema.purchaseOrders.id, po.id));
    }
  });
  revalidatePath("/compras");
  redirect("/compras?status=RASCUNHO");
}
