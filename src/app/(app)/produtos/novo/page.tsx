import { PageHeader } from "@/components/ui";
import { ProductForm } from "../product-form";
import { getPricingSettings, listActiveMaterials } from "../queries";

export const metadata = { title: "Novo produto" };

export default async function NewProductPage() {
  const [materials, settings] = await Promise.all([listActiveMaterials(), getPricingSettings()]);
  return (
    <>
      <PageHeader title="Novo produto" />
      <ProductForm materials={materials} settings={settings} />
    </>
  );
}
