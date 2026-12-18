import Link from "next/link";
import type { PortfolioCard } from "@/lib/site-server";
import { imageUrl } from "@/lib/site-server";
import { CATEGORY_LABEL, CoverArt } from "./cover-art";
import { Parallax } from "./parallax";

export function WorkCard({ item, className = "", sizes = "tall" }: { item: PortfolioCard; className?: string; sizes?: "tall" | "wide" | "square" | "banner" }) {
  const aspect = { tall: "aspect-[4/5]", wide: "aspect-[16/10]", square: "aspect-square", banner: "aspect-[16/10] md:aspect-[21/8]" }[sizes];
  return (
    <Link href={`/portfolio/${item.slug}`} className={`group relative block overflow-hidden rounded-3xl border border-white/10 bg-[#0d0b12] ${className}`}>
      <div className={`relative w-full ${aspect} h-full`}>
        <Parallax speed={-0.08} zoom={0.18} className="absolute inset-0" innerClassName="absolute inset-0">
        {item.cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl(item.cover)} alt={item.title} loading="lazy" className="zoom-img absolute inset-0 h-full w-full object-cover" />
        ) : (
          <CoverArt uid={`c${item.id}`} category={item.category} accent={item.accent} title={item.title} />
        )}
        </Parallax>
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
        {item.demo && <span className="absolute top-4 left-4 rounded-full bg-black/60 px-2.5 py-1 text-[10px] tracking-widest text-white/70 uppercase backdrop-blur">Exemplo</span>}
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 sm:p-6">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold tracking-[0.2em] uppercase" style={{ color: item.accent }}>
              {CATEGORY_LABEL[item.category] ?? item.category}
            </div>
            <h3 className="font-display mt-1.5 truncate text-xl font-semibold text-white sm:text-2xl">{item.title}</h3>
            {(item.location || item.year) && <p className="mt-1 text-xs text-white/60">{[item.location, item.year].filter(Boolean).join(" · ")}</p>}
          </div>
          <span className="flex h-11 w-11 shrink-0 -translate-x-2 items-center justify-center rounded-full bg-white text-black opacity-0 transition duration-500 group-hover:translate-x-0 group-hover:opacity-100" aria-hidden>
            ↗
          </span>
        </div>
      </div>
    </Link>
  );
}
