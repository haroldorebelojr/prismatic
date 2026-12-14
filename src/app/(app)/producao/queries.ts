import { eq, inArray, notInArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { sumRequirements } from "@/lib/operations";
import { stockRows } from "@/lib/operations-server";

/** Ordens com cliente, itens e se falta insumo (estoque − reservas < 0 em algum insumo que ela usa). */
export async function listOrders(statuses?: string[]) {
  const o = schema.productionOrders;
  const rows = await db
    .select({ o, customer: schema.customers.name, quoteNumber: schema.quotes.number })
    .from(o)
    .innerJoin(schema.customers, eq(schema.customers.id, o.customerId))
    .leftJoin(schema.quotes, eq(schema.quotes.id, o.quoteId))
    .where(statuses ? inArray(o.status, statuses as "AGUARDANDO"[]) : notInArray(o.status, ["CANCELADO"]));
  const ids = rows.map((r) => r.o.id);
  const items = ids.length
    ? await db.select().from(schema.productionOrderItems).where(inArray(schema.productionOrderItems.productionOrderId, ids))
    : [];
  const stock = await stockRows();
  return rows.map((r) => {
    const its = items.filter((i) => i.productionOrderId === r.o.id).sort((a, b) => a.position - b.position);
    const reqs = sumRequirements(its.map((i) => i.requirements));
    const short = r.o.materialsIssued ? [] : reqs.filter((q) => {
      const s = stock.get(q.materialId);
      return !s || s.stock - s.reserved < 0;
    });
    return {
      ...r,
      items: its,
      requirements: reqs,
      short,
      minutes: its.reduce((s, i) => s + Number(i.machineMinutes) + Number(i.laborMinutes), 0),
      hasInstall: its.some((i) => i.type === "INSTALACAO"),
    };
  });
}
