import { notFound, redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { PageHeader } from "@/components/ui";
import { purchaseFormData } from "../../queries";
import { PurchaseForm } from "../../purchase-form";

export default async function EditPurchasePage({ params }: PageProps<"/compras/[id]/editar">) {
  const { id } = await params;
  const [po] = await db.select().from(schema.purchaseOrders).where(eq(schema.purchaseOrders.id, Number(id)));
  if (!po) notFound();
  if (po.status !== "RASCUNHO") redirect(`/compras/${po.id}`);
  const [items, { suppliers, materials }] = await Promise.all([
    db.select().from(schema.purchaseOrderItems).where(eq(schema.purchaseOrderItems.purchaseOrderId, po.id)).orderBy(schema.purchaseOrderItems.id),
    purchaseFormData(),
  ]);
  return (
    <>
      <PageHeader title={`Editar pedido ${po.number}`} />
      <PurchaseForm
        initial={{
          id: po.id,
          supplierId: po.supplierId,
          expectedDate: po.expectedDate ?? "",
          freight: Number(po.freight),
          notes: po.notes ?? "",
          items: items.map((i) => ({ materialId: i.materialId, quantity: Number(i.quantity), unitCost: Number(i.unitCost) })),
        }}
        suppliers={suppliers}
        materials={materials}
      />
    </>
  );
}
