import { PageHeader } from "@/components/ui";
import { isoDatePlusDays } from "@/lib/format";
import { purchaseFormData } from "../queries";
import { PurchaseForm } from "../purchase-form";

export const metadata = { title: "Novo pedido de compra" };

export default async function NewPurchasePage({ searchParams }: PageProps<"/compras/novo">) {
  const sp = await searchParams;
  const { suppliers, materials } = await purchaseFormData();
  const mat = materials.find((m) => m.id === Number(sp.insumo));
  const supplierId = Number(sp.fornecedor) || mat?.supplierId || 0;
  return (
    <>
      <PageHeader title="Novo pedido de compra" />
      <PurchaseForm
        initial={{
          supplierId,
          expectedDate: isoDatePlusDays(3),
          freight: 0,
          notes: "",
          items: mat ? [{ materialId: mat.id, quantity: 1, unitCost: Number(mat.unitCost) }] : [{ materialId: 0, quantity: 1, unitCost: 0 }],
        }}
        suppliers={suppliers}
        materials={materials}
      />
    </>
  );
}
