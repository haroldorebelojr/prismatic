import Link from "next/link";
import { asc, desc, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { Badge, Empty, LinkButton, PageHeader } from "@/components/ui";
import { SERVICE_BY_KEY, isServiceKey } from "@/lib/site";

export const metadata = { title: "Portfólio do site" };

export default async function PortfolioAdmin() {
  const p = schema.portfolioItems;
  const rows = await db
    .select({ p, photos: sql<number>`(select count(*)::int from portfolio_images i where i.item_id = ${p.id})`, cover: sql<number | null>`(select i.id from portfolio_images i where i.item_id = ${p.id} order by i.position, i.id limit 1)` })
    .from(p)
    .orderBy(asc(p.position), desc(p.createdAt));
  return (
    <>
      <PageHeader
        title="Portfólio"
        subtitle="Trabalhos mostrados no site. Os marcados como destaque aparecem na página inicial; a ordem segue o número de posição."
        actions={<LinkButton href="/site/portfolio/novo">Novo trabalho</LinkButton>}
      />
      {rows.length === 0 ? (
        <div className="card"><Empty>Nenhum trabalho ainda. Cadastre o primeiro com fotos boas: é o que mais vende no site.</Empty></div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {rows.map(({ p: r, photos, cover }) => (
            <Link key={r.id} href={`/site/portfolio/${r.id}`} className="card group overflow-hidden hover:ring-2 hover:ring-indigo-300">
              <div className="relative h-40 bg-slate-900">
                {cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/api/site/publico/imagem/${cover}`} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-white/50" style={{ background: `radial-gradient(circle at 50% 50%, ${r.accent}55, #0d0b12 70%)` }}>sem foto (capa desenhada)</div>
                )}
              </div>
              <div className="p-3">
                <div className="font-medium">{r.title}</div>
                <div className="mt-1 flex flex-wrap gap-1.5 text-xs">
                  <Badge label={isServiceKey(r.category) ? SERVICE_BY_KEY[r.category].name : r.category} />
                  {r.featured && <Badge label="Destaque" color="bg-amber-100 text-amber-800" />}
                  {!r.published && <Badge label="Oculto" color="bg-slate-200 text-slate-600" />}
                  {r.demo && <Badge label="Exemplo" color="bg-fuchsia-100 text-fuchsia-800" />}
                  <span className="text-slate-500">{photos} foto{photos === 1 ? "" : "s"}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
