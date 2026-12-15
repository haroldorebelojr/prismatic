import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { PageHeader } from "@/components/ui";
import { addBusinessDays } from "@/lib/operations";
import { customerAddress } from "@/lib/logistics";
import { todayISO } from "@/lib/format";
import { DeliveryForm, type DeliveryValues } from "../delivery-form";
import { formOptions } from "../queries";

export const metadata = { title: "Agendar" };

export default async function NewDeliveryPage({ searchParams }: PageProps<"/entregas/novo">) {
  const sp = await searchParams;
  const opts = await formOptions();
  const initial: DeliveryValues = { kind: "ENTREGA", date: addBusinessDays(new Date(`${todayISO()}T12:00:00Z`), 1), team: [] };
  const opId = Number(sp.op || 0);
  if (opId) {
    const [op] = await db.select().from(schema.productionOrders).where(eq(schema.productionOrders.id, opId));
    if (op) {
      const [c] = await db.select().from(schema.customers).where(eq(schema.customers.id, op.customerId));
      const items = await db.select({ type: schema.productionOrderItems.type }).from(schema.productionOrderItems).where(eq(schema.productionOrderItems.productionOrderId, opId));
      initial.productionOrderId = op.id;
      initial.customerId = op.customerId;
      initial.kind = items.some((i) => i.type === "INSTALACAO") ? "INSTALACAO" : "ENTREGA";
      if (op.dueDate && op.dueDate >= todayISO()) initial.date = op.dueDate;
      if (c) {
        initial.address = customerAddress(c);
        initial.contact = [c.contactName, c.phone].filter(Boolean).join(" · ");
      }
      if (!opts.orders.some((o) => o.id === op.id)) opts.orders.push({ id: op.id, number: op.number, title: op.title, customerId: op.customerId });
    }
  }
  return (
    <>
      <PageHeader title="Agendar entrega ou instalação" subtitle="Vindo de uma ordem de produção, cliente e endereço já vêm preenchidos." />
      <DeliveryForm initial={initial} {...opts} />
    </>
  );
}
