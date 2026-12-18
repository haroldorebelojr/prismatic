import Link from "next/link";
import { notFound } from "next/navigation";
import { getPortfolioItem, imageUrl, listPortfolio } from "@/lib/site-server";
import { isServiceKey, SERVICE_BY_KEY } from "@/lib/site";
import { CATEGORY_LABEL, CoverArt } from "../../_components/cover-art";
import { Gallery } from "../../_components/gallery";
import { Parallax } from "../../_components/parallax";
import { Reveal } from "../../_components/reveal";
import { WorkCard } from "../../_components/work-card";

export async function generateMetadata({ params }: PageProps<"/portfolio/[slug]">) {
  const item = await getPortfolioItem((await params).slug);
  return { title: item?.title ?? "Portfólio", description: item?.summary ?? undefined };
}

export default async function WorkPage({ params }: PageProps<"/portfolio/[slug]">) {
  const item = await getPortfolioItem((await params).slug);
  if (!item) notFound();
  const others = (await listPortfolio()).filter((o) => o.id !== item.id);
  const related = [...others.filter((o) => o.category === item.category), ...others.filter((o) => o.category !== item.category)].slice(0, 3);
  const service = isServiceKey(item.category) ? SERVICE_BY_KEY[item.category] : null;
  const facts = [
    { l: "Categoria", v: CATEGORY_LABEL[item.category] ?? item.category },
    { l: "Cliente", v: item.client },
    { l: "Local", v: item.location },
    { l: "Ano", v: item.year ? String(item.year) : null },
  ].filter((f) => f.v);

  return (
    <main className="pt-32 md:pt-40">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <Reveal>
          <Link href="/portfolio" className="text-sm text-white/50 transition hover:text-white">← Portfólio</Link>
          <Parallax speed={-0.1} fade>
            <h1 className="font-display mt-6 max-w-5xl text-5xl leading-[0.95] font-semibold md:text-8xl">{item.title}</h1>
          </Parallax>
          {item.summary && <p className="mt-6 max-w-2xl text-xl text-white/65">{item.summary}</p>}
        </Reveal>
      </div>

      <Reveal delay={100} className="mx-auto mt-14 max-w-7xl px-5 md:px-8">
        {item.images.length ? (
          <Gallery title={item.title} images={item.images.map((i) => ({ src: imageUrl(i.id), alt: i.alt ?? "" }))} />
        ) : (
          <div className="relative aspect-[16/9] overflow-hidden rounded-3xl border border-white/10">
            <Parallax speed={-0.15} zoom={0.2} className="absolute inset-0" innerClassName="absolute inset-0">
              <CoverArt uid="hero" category={item.category} accent={item.accent} title={item.title} />
            </Parallax>
          </div>
        )}
      </Reveal>

      <div className="mx-auto mt-16 grid max-w-7xl gap-12 px-5 md:grid-cols-12 md:px-8">
        <Reveal className="md:col-span-4">
          <dl className="space-y-5 border-t border-white/10 pt-6">
            {facts.map((f) => (
              <div key={f.l}>
                <dt className="text-xs tracking-[0.2em] text-[var(--muted)] uppercase">{f.l}</dt>
                <dd className="mt-1 text-lg">{f.v}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
        <Reveal delay={100} className="md:col-span-8">
          {item.description && <div className="border-t border-white/10 pt-6 text-lg leading-relaxed whitespace-pre-line text-white/75">{item.description}</div>}
          <div className="mt-10 flex flex-wrap items-center gap-4 rounded-3xl border border-white/10 bg-white/[0.03] p-6">
            <p className="flex-1 text-lg">Quer algo nessa linha para a sua marca?</p>
            <Link href={`/orcamento?${new URLSearchParams({ servico: service?.key ?? "NEON", origem: `portfolio:${item.slug}` })}`} className="btn-glow rounded-full px-6 py-3 font-semibold">
              Pedir um parecido
            </Link>
          </div>
        </Reveal>
      </div>

      {related.length > 0 && (
        <section className="mx-auto mt-28 max-w-7xl px-5 pb-28 md:px-8">
          <h2 className="font-display text-3xl font-semibold md:text-4xl">Veja também</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {related.map((r) => <WorkCard key={r.id} item={r} sizes="square" />)}
          </div>
        </section>
      )}
    </main>
  );
}
