import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { PageHeader } from "@/components/ui";
import { MaterialForm } from "../material-form";
import { listCategories, listSupplierOptions } from "../queries";
import { deleteMaterial } from "../actions";

export default async function MaterialPage({ params, searchParams }: PageProps<"/insumos/[id]">) {
  const { id } = await params;
  const { erro } = await searchParams;
  const [material] = await db.select().from(schema.materials).where(eq(schema.materials.id, Number(id)));
  if (!material) notFound();
  return (
    <>
      <PageHeader title={material.name} subtitle="Editar insumo" />
      {erro === "em-uso" && (
        <p className="mb-4 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Este insumo é usado em um modelo de produto. Desative-o em vez de excluir.
        </p>
      )}
      <MaterialForm material={material} categories={await listCategories()} suppliers={await listSupplierOptions()} />
      <form action={deleteMaterial} className="mt-8">
        <input type="hidden" name="id" value={material.id} />
        <button className="btn-danger">Excluir insumo</button>
      </form>
    </>
  );
}
