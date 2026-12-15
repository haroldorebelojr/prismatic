import { and, gte, lt, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { addMonths } from "@/lib/finance";

/** Minutos apontados por funcionário no mês (total e em OPs). */
export async function minutesByEmployee(month: string) {
  const from = `${month}-01`;
  const t = schema.timeEntries;
  const rows = await db
    .select({ id: t.employeeId, total: sql<number>`sum(${t.minutes})::int`, onOrders: sql<number>`coalesce(sum(${t.minutes}) filter (where ${t.productionOrderId} is not null or ${t.deliveryId} is not null), 0)::int` })
    .from(t)
    .where(and(gte(t.date, from), lt(t.date, addMonths(from, 1))))
    .groupBy(t.employeeId);
  return new Map(rows.map((r) => [r.id, r]));
}
