import { PageHeader } from "@/components/ui";
import { MaterialForm } from "../material-form";
import { listCategories, listSupplierOptions } from "../queries";

export const metadata = { title: "Novo insumo" };

export default async function NewMaterialPage() {
  return (
    <>
      <PageHeader title="Novo insumo" />
      <MaterialForm categories={await listCategories()} suppliers={await listSupplierOptions()} />
    </>
  );
}
