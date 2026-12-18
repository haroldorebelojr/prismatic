import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { PageHeader } from "@/components/ui";
import { deletePortfolioItem } from "../../actions";
import { ImagesPanel } from "../images-panel";
import { PortfolioItemForm } from "../item-form";

export const metadata = { title: "Trabalho do portfólio" };

export default async function EditWork({ params, searchParams }: PageProps<"/site/portfolio/[id]">) {
  const id = Number((await params).id);
  const { salvo } = await searchParams;
  const [item] = await db.select().from(schema.portfolioItems).where(eq(schema.portfolioItems.id, id));
  if (!item) notFound();
  const images = await db.select({ id: schema.portfolioImages.id }).from(schema.portfolioImages).where(eq(schema.portfolioImages.itemId, id)).orderBy(asc(schema.portfolioImages.position), asc(schema.portfolioImages.id));
  return (
    <>
      <PageHeader
        title={item.title}
        subtitle={salvo ? "Salvo." : item.demo ? "Trabalho de exemplo: edite com um trabalho real ou apague." : undefined}
        actions={item.published ? <a href={`/portfolio/${item.slug}`} target="_blank" className="btn-secondary">Ver no site ↗</a> : undefined}
      />
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3"><PortfolioItemForm item={item} /></div>
        <div className="space-y-4 lg:col-span-2">
          <ImagesPanel itemId={item.id} images={images} />
          <form action={deletePortfolioItem}>
            <input type="hidden" name="id" value={item.id} />
            <button className="text-xs text-rose-600 hover:underline">Apagar este trabalho</button>
          </form>
        </div>
      </div>
    </>
  );
}
