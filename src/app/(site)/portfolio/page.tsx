import Link from "next/link";
import { listPortfolio } from "@/lib/site-server";
import { CATEGORY_LABEL } from "../_components/cover-art";
import { PortfolioBrowser } from "../_components/portfolio-browser";
import { Reveal } from "../_components/reveal";
import { WorkCard } from "../_components/work-card";

export const metadata = { title: "Portfólio" };

export default async function PortfolioPage() {
  const items = await listPortfolio();
  const cats = Object.entries(CATEGORY_LABEL)
    .map(([key, label]) => ({ key, label, count: items.filter((i) => i.category === key).length }))
    .filter((c) => c.count > 0);
  return (
    <main className="mx-auto max-w-7xl px-5 pt-36 pb-28 md:px-8 md:pt-44">
      <Reveal>
        <p className="text-xs font-semibold tracking-[0.25em] text-[var(--muted)] uppercase">Portfólio</p>
        <h1 className="font-display mt-4 text-6xl leading-[0.92] font-semibold md:text-8xl">
          Luz que <span className="font-serif-i text-spectrum">já acendemos</span>.
        </h1>
      </Reveal>
      <div className="mt-14">
        {items.length ? (
          <PortfolioBrowser cats={cats} items={items.map((i) => ({ category: i.category, node: <WorkCard item={i} sizes="square" /> }))} />
        ) : (
          <p className="text-white/60">Estamos fotografando os trabalhos. Enquanto isso, <Link href="/orcamento" className="underline">conte sua ideia</Link>.</p>
        )}
      </div>
    </main>
  );
}
