"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { requireRole } from "@/lib/auth";
import { PRODUCTION_FLOW } from "@/lib/format";
import { createProductionOrderFromQuote, issueMaterials, reverseMaterials } from "@/lib/operations-server";

type Status = (typeof schema.productionStatus.enumValues)[number];

function refresh(id?: number) {
  revalidatePath("/producao");
  revalidatePath("/estoque");
  revalidatePath("/painel");
  if (id) revalidatePath(`/producao/${id}`);
}

/** Avança ou volta uma etapa. Ao entrar em produção, dá baixa nos insumos; ao voltar para "Aguardando", devolve. */
export async function moveProduction(f: FormData) {
  const user = await requireRole("ADMIN", "PRODUCAO");
  const id = Number(f.get("id"));
  const to = String(f.get("to")) as Status;
  await db.transaction(async (tx) => {
    const [op] = await tx.select().from(schema.productionOrders).where(eq(schema.productionOrders.id, id)).for("update");
    if (!op || !(PRODUCTION_FLOW as readonly string[]).includes(to)) return;
    if (op.status === "CANCELADO" && to !== "AGUARDANDO") return;
    const patch: Partial<typeof schema.productionOrders.$inferInsert> = { status: to, updatedAt: new Date() };
    const flowIdx = (s: string) => (PRODUCTION_FLOW as readonly string[]).indexOf(s);
    if (flowIdx(to) >= flowIdx("PRODUCAO")) {
      await issueMaterials(tx, id, user.id);
      if (!op.startedAt) patch.startedAt = new Date();
    } else {
      await reverseMaterials(tx, id, user.id);
      patch.startedAt = null;
    }
    if (to === "PRONTO" && !op.finishedAt) patch.finishedAt = new Date();
    if (to === "ENTREGUE") patch.deliveredAt = new Date();
    if (flowIdx(to) < flowIdx("PRONTO")) patch.finishedAt = null;
    if (flowIdx(to) < flowIdx("ENTREGUE")) patch.deliveredAt = null;
    await tx.update(schema.productionOrders).set(patch).where(eq(schema.productionOrders.id, id));
  });
  refresh(id);
  revalidatePath("/producao/entregues");
}

/** Cancela e devolve ao estoque o que já tinha sido baixado. */
export async function cancelProduction(f: FormData) {
  const user = await requireRole("ADMIN", "PRODUCAO");
  const id = Number(f.get("id"));
  await db.transaction(async (tx) => {
    await reverseMaterials(tx, id, user.id);
    await tx.update(schema.productionOrders).set({ status: "CANCELADO", updatedAt: new Date() }).where(eq(schema.productionOrders.id, id));
  });
  refresh(id);
}

export async function issueNow(f: FormData) {
  const user = await requireRole("ADMIN", "PRODUCAO");
  const id = Number(f.get("id"));
  await db.transaction((tx) => issueMaterials(tx, id, user.id));
  refresh(id);
}

export async function updateProduction(f: FormData) {
  await requireRole("ADMIN", "PRODUCAO");
  const id = Number(f.get("id"));
  const due = String(f.get("dueDate") ?? "");
  await db
    .update(schema.productionOrders)
    .set({
      dueDate: /^\d{4}-\d{2}-\d{2}$/.test(due) ? due : null,
      priority: f.get("priority") === "on" ? 1 : 0,
      notes: String(f.get("notes") ?? "").trim() || null,
      updatedAt: new Date(),
    })
    .where(eq(schema.productionOrders.id, id));
  refresh(id);
}

export async function toggleItemDone(f: FormData) {
  await requireRole("ADMIN", "PRODUCAO");
  const itemId = Number(f.get("itemId"));
  const [it] = await db
    .update(schema.productionOrderItems)
    .set({ done: sql`not ${schema.productionOrderItems.done}` })
    .where(eq(schema.productionOrderItems.id, itemId))
    .returning({ orderId: schema.productionOrderItems.productionOrderId });
  refresh(it?.orderId);
}

export async function createFromQuote(f: FormData) {
  await requireRole("ADMIN", "PRODUCAO");
  const quoteId = Number(f.get("quoteId"));
  const id = await db.transaction((tx) => createProductionOrderFromQuote(tx, quoteId));
  refresh();
  redirect(`/producao/${id}`);
}
