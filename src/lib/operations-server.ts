/** Operações da etapa 2 que mexem no banco: sempre dentro de uma transação. */
import { and, eq, inArray, sql } from "drizzle-orm";
import { db, schema } from "../db";
import { addBusinessDays, newCostAfterPurchase, requirementsFor, specsFor, sumRequirements, type CostMode, type StockRow } from "./operations";

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Kind = (typeof schema.movementKind.enumValues)[number];

/** Move o saldo de um insumo e grava o histórico. quantity > 0 entra, < 0 sai. */
export async function moveStock(
  tx: Tx,
  m: { materialId: number; kind: Kind; quantity: number; unitCost?: number | null; note?: string | null; purchaseOrderId?: number; productionOrderId?: number; userId?: number | null; costMode?: CostMode },
) {
  const [row] = await tx
    .select({ stock: schema.materials.stockQty, cost: schema.materials.unitCost })
    .from(schema.materials)
    .where(eq(schema.materials.id, m.materialId))
    .for("update");
  if (!row) throw new Error(`Insumo ${m.materialId} não encontrado`);
  const before = Number(row.stock);
  const after = Math.round((before + m.quantity) * 10000) / 10000;
  const patch: { stockQty: string; unitCost?: string } = { stockQty: String(after) };
  if (m.kind === "COMPRA" && m.unitCost != null && m.quantity > 0) {
    patch.unitCost = String(newCostAfterPurchase(m.costMode ?? "MEDIO", before, Number(row.cost), m.quantity, m.unitCost));
  }
  await tx.update(schema.materials).set(patch).where(eq(schema.materials.id, m.materialId));
  await tx.insert(schema.stockMovements).values({
    materialId: m.materialId,
    kind: m.kind,
    quantity: String(m.quantity),
    unitCost: m.unitCost != null ? String(m.unitCost) : row.cost,
    balanceAfter: String(after),
    note: m.note ?? null,
    purchaseOrderId: m.purchaseOrderId,
    productionOrderId: m.productionOrderId,
    userId: m.userId ?? null,
  });
  return after;
}

/** Estoque, reservado (ordens sem baixa) e a caminho (compras enviadas) de cada insumo. */
export async function stockRows(materialIds?: number[]): Promise<Map<number, StockRow>> {
  const where = materialIds?.length ? inArray(schema.materials.id, materialIds) : undefined;
  const mats = await db.select({ id: schema.materials.id, stock: schema.materials.stockQty, min: schema.materials.minStockQty }).from(schema.materials).where(where);
  const reserved = await db.execute<{ material_id: number; qty: string }>(sql`
    select (r->>'materialId')::int as material_id, sum((r->>'quantity')::numeric) as qty
    from production_order_items i
    join production_orders o on o.id = i.production_order_id
    cross join lateral jsonb_array_elements(i.requirements) r
    where o.materials_issued = false and o.status not in ('CANCELADO', 'ENTREGUE')
    group by 1`);
  const onOrder = await db.execute<{ material_id: number; qty: string }>(sql`
    select i.material_id, sum(i.quantity - i.received_qty) as qty
    from purchase_order_items i join purchase_orders p on p.id = i.purchase_order_id
    where p.status in ('ENVIADO', 'PARCIAL') and i.quantity > i.received_qty
    group by 1`);
  const res = new Map(reserved.rows.map((r) => [Number(r.material_id), Number(r.qty)]));
  const ord = new Map(onOrder.rows.map((r) => [Number(r.material_id), Number(r.qty)]));
  return new Map(mats.map((m) => [m.id, { id: m.id, stock: Number(m.stock), min: Number(m.min), reserved: res.get(m.id) ?? 0, onOrder: ord.get(m.id) ?? 0 }]));
}

export async function nextNumber(tx: Tx, table: "production_orders" | "purchase_orders", start: number) {
  const r = await tx.execute<{ next: number }>(sql`select coalesce(max(number), ${start}) + 1 as next from ${sql.identifier(table)}`);
  return Number(r.rows[0].next);
}

/** Orçamento aprovado → ordem de produção com itens, medidas e insumos. Não duplica. */
export async function createProductionOrderFromQuote(tx: Tx, quoteId: number) {
  const [existing] = await tx.select({ id: schema.productionOrders.id }).from(schema.productionOrders).where(eq(schema.productionOrders.quoteId, quoteId));
  if (existing) return existing.id;
  const [q] = await tx.select().from(schema.quotes).where(eq(schema.quotes.id, quoteId));
  if (!q) throw new Error("Orçamento não encontrado");
  const items = await tx.select().from(schema.quoteItems).where(eq(schema.quoteItems.quoteId, quoteId)).orderBy(schema.quoteItems.position);
  const number = await nextNumber(tx, "production_orders", 5000);
  const approved = q.approvedAt ?? new Date();
  const [op] = await tx
    .insert(schema.productionOrders)
    .values({
      number,
      quoteId,
      customerId: q.customerId,
      title: q.title,
      dueDate: q.deliveryDays != null ? addBusinessDays(approved, q.deliveryDays) : null,
      notes: q.notes,
    })
    .returning({ id: schema.productionOrders.id });
  if (items.length)
    await tx.insert(schema.productionOrderItems).values(
      items.map((it, i) => {
        const quantity = Number(it.quantity);
        return {
          productionOrderId: op.id,
          position: i,
          type: it.type,
          description: it.description,
          quantity: it.quantity,
          specs: specsFor({ widthCm: Number(it.widthCm), heightCm: Number(it.heightCm), linearM: Number(it.linearM), calc: it.calc }),
          machineMinutes: String(Number(it.machineMinutes) * quantity),
          laborMinutes: String(Number(it.laborMinutes) * quantity),
          requirements: requirementsFor(it.materials, quantity),
        };
      }),
    );
  return op.id;
}

/** Dá baixa de todos os insumos da ordem (uma vez só). */
export async function issueMaterials(tx: Tx, orderId: number, userId: number | null) {
  const [op] = await tx.select().from(schema.productionOrders).where(eq(schema.productionOrders.id, orderId)).for("update");
  if (!op || op.materialsIssued) return false;
  const items = await tx.select({ requirements: schema.productionOrderItems.requirements }).from(schema.productionOrderItems).where(eq(schema.productionOrderItems.productionOrderId, orderId));
  for (const r of sumRequirements(items.map((i) => i.requirements))) {
    await moveStock(tx, { materialId: r.materialId, kind: "PRODUCAO", quantity: -r.quantity, note: `OP ${op.number}`, productionOrderId: orderId, userId });
  }
  await tx.update(schema.productionOrders).set({ materialsIssued: true, updatedAt: new Date() }).where(eq(schema.productionOrders.id, orderId));
  return true;
}

/** Devolve ao estoque o que a ordem baixou (ordem cancelada). */
export async function reverseMaterials(tx: Tx, orderId: number, userId: number | null) {
  const [op] = await tx.select().from(schema.productionOrders).where(eq(schema.productionOrders.id, orderId)).for("update");
  if (!op || !op.materialsIssued) return false;
  const moves = await tx
    .select({ materialId: schema.stockMovements.materialId, total: sql<string>`sum(${schema.stockMovements.quantity})` })
    .from(schema.stockMovements)
    .where(and(eq(schema.stockMovements.productionOrderId, orderId), inArray(schema.stockMovements.kind, ["PRODUCAO", "ESTORNO"])))
    .groupBy(schema.stockMovements.materialId);
  for (const m of moves) {
    const back = -Number(m.total);
    if (back > 0) await moveStock(tx, { materialId: m.materialId, kind: "ESTORNO", quantity: back, note: `Estorno da OP ${op.number}`, productionOrderId: orderId, userId });
  }
  await tx.update(schema.productionOrders).set({ materialsIssued: false, updatedAt: new Date() }).where(eq(schema.productionOrders.id, orderId));
  return true;
}

/** Recebe quantidades de um pedido de compra: entra no estoque e atualiza o custo. */
export async function receivePurchase(tx: Tx, poId: number, lines: { itemId: number; quantity: number; unitCost?: number }[], userId: number | null) {
  const [po] = await tx.select().from(schema.purchaseOrders).where(eq(schema.purchaseOrders.id, poId)).for("update");
  if (!po || !["ENVIADO", "PARCIAL"].includes(po.status)) throw new Error("Só dá para receber pedidos enviados.");
  const [cfg] = await tx.select({ mode: schema.settings.costUpdateMode }).from(schema.settings);
  const items = await tx.select().from(schema.purchaseOrderItems).where(eq(schema.purchaseOrderItems.purchaseOrderId, poId));
  const byId = new Map(items.map((i) => [i.id, i]));
  for (const l of lines) {
    const it = byId.get(l.itemId);
    if (!it || !(l.quantity > 0)) continue;
    const cost = l.unitCost ?? Number(it.unitCost);
    await moveStock(tx, { materialId: it.materialId, kind: "COMPRA", quantity: l.quantity, unitCost: cost, note: `Pedido de compra ${po.number}`, purchaseOrderId: poId, userId, costMode: (cfg?.mode as CostMode) ?? "MEDIO" });
    it.receivedQty = String(Number(it.receivedQty) + l.quantity);
    await tx.update(schema.purchaseOrderItems).set({ receivedQty: it.receivedQty, unitCost: String(cost) }).where(eq(schema.purchaseOrderItems.id, it.id));
  }
  const complete = items.every((i) => Number(i.receivedQty) >= Number(i.quantity));
  await tx
    .update(schema.purchaseOrders)
    .set({ status: complete ? "RECEBIDO" : "PARCIAL", receivedAt: complete ? new Date() : null, updatedAt: new Date() })
    .where(eq(schema.purchaseOrders.id, poId));
}

export async function purchaseTotal(tx: Tx, poId: number) {
  const [r] = await tx
    .select({ total: sql<string>`coalesce(sum(${schema.purchaseOrderItems.quantity} * ${schema.purchaseOrderItems.unitCost}), 0)` })
    .from(schema.purchaseOrderItems)
    .where(eq(schema.purchaseOrderItems.purchaseOrderId, poId));
  return Number(r.total);
}
