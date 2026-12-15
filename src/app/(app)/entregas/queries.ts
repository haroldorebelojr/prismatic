import { and, asc, eq, inArray, ne } from "drizzle-orm";
import { db, schema } from "@/db";
import { customerAddress } from "@/lib/logistics";

export async function formOptions() {
  const [customers, orders, employees] = await Promise.all([
    db.select().from(schema.customers).orderBy(asc(schema.customers.name)),
    db
      .select({ id: schema.productionOrders.id, number: schema.productionOrders.number, title: schema.productionOrders.title, customerId: schema.productionOrders.customerId })
      .from(schema.productionOrders)
      .where(and(ne(schema.productionOrders.status, "CANCELADO"), ne(schema.productionOrders.status, "ENTREGUE")))
      .orderBy(asc(schema.productionOrders.number)),
    db.select({ id: schema.employees.id, name: schema.employees.name, role: schema.employees.role }).from(schema.employees).where(eq(schema.employees.active, true)).orderBy(asc(schema.employees.name)),
  ]);
  return {
    customers: customers.map((c) => ({ id: c.id, name: c.name, address: customerAddress(c), phone: c.phone, contactName: c.contactName })),
    orders,
    employees,
  };
}

export async function employeeNames(ids: number[]) {
  if (!ids.length) return new Map<number, string>();
  const rows = await db.select({ id: schema.employees.id, name: schema.employees.name }).from(schema.employees).where(inArray(schema.employees.id, ids));
  return new Map(rows.map((r) => [r.id, r.name]));
}
