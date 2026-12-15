"use server";

import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { requireRole } from "@/lib/auth";
import { purchaseAdvice, type PurchaseAdvice } from "@/lib/ai/ops-agents";
import { aiConfigured } from "@/lib/ai/run";
import { nextNumber, purchaseTotal } from "@/lib/operations-server";

export async function runPurchaseAgent(_prev: { error?: string } | undefined) {
  const user = await requireRole("ADMIN");
  if (!aiConfigured()) return { error: "A IA ainda não está ligada (Configurações → Agentes de IA)." };
  const r = await purchaseAdvice(user.id);
  if (r.status !== "OK") return { error: r.text };
  revalidatePath("/compras/ia");
  return {};
}

/** Só aqui algo é gravado: o usuário confirmou o pedido sugerido. Vira rascunho, ainda não enviado. */
export async function createSuggestedOrder(f: FormData) {
  const user = await requireRole("ADMIN");
  const runId = Number(f.get("runId"));
  const idx = Number(f.get("idx"));
  const [run] = await db.select().from(schema.agentRuns).where(and(eq(schema.agentRuns.id, runId), eq(schema.agentRuns.agent, "COMPRAS")));
  const advice = run?.result as (PurchaseAdvice & { criados?: Record<string, number> }) | null;
  const order = advice?.pedidos?.[idx];
  if (!run || !advice || !order) redirect("/compras/ia");
  if (advice.criados?.[idx]) redirect(`/compras/${advice.criados[idx]}`);
  const [sup] = await db.select({ id: schema.suppliers.id }).from(schema.suppliers).where(eq(schema.suppliers.id, order.fornecedor_id));
  const ids = order.itens.map((i) => i.insumo_id);
  const mats = ids.length ? await db.select().from(schema.materials).where(inArray(schema.materials.id, ids)) : [];
  const byId = new Map(mats.map((m) => [m.id, m]));
  const items = order.itens.filter((i) => byId.has(i.insumo_id) && i.quantidade > 0);
  if (!sup || !items.length) redirect("/compras/ia?erro=pedido-invalido");
  const poId = await db.transaction(async (tx) => {
    const number = await nextNumber(tx, "purchase_orders", 100);
    const [po] = await tx
      .insert(schema.purchaseOrders)
      .values({ number, supplierId: sup.id, createdById: user.id, notes: "Sugerido pelo agente de compras" })
      .returning({ id: schema.purchaseOrders.id });
    await tx.insert(schema.purchaseOrderItems).values(items.map((i) => ({ purchaseOrderId: po.id, materialId: i.insumo_id, quantity: String(i.quantidade), unitCost: String(byId.get(i.insumo_id)!.unitCost) })));
    await tx.update(schema.purchaseOrders).set({ total: String(await purchaseTotal(tx, po.id)) }).where(eq(schema.purchaseOrders.id, po.id));
    await tx.update(schema.agentRuns).set({ result: { ...advice, criados: { ...(advice.criados ?? {}), [idx]: po.id } } }).where(eq(schema.agentRuns.id, runId));
    return po.id;
  });
  revalidatePath("/compras");
  redirect(`/compras/${poId}`);
}
