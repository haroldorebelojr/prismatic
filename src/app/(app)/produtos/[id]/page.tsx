import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { PageHeader } from "@/components/ui";
import { ProductForm } from "../product-form";
import { getPricingSettings, listActiveMaterials } from "../queries";

export default async function ProductPage({ params }: PageProps<"/produtos/[id]">) {
  const { id } = await params;
  const [product] = await db.select().from(schema.products).where(eq(schema.products.id, Number(id)));
  if (!product) notFound();
  const [materials, settings] = await Promise.all([listActiveMaterials(), getPricingSettings()]);
  return (
    <>
      <PageHeader title={product.name} subtitle="Editar produto" />
      <ProductForm product={product} materials={materials} settings={settings} />
    </>
  );
}
