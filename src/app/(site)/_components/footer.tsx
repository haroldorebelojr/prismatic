import Link from "next/link";
import type { SiteData } from "@/lib/site-server";
import { instagramLink, SERVICES, whatsappLink } from "@/lib/site";
import { PrismMark, Wordmark } from "./logo";

export function SiteFooter({ site }: { site: SiteData }) {
  const wa = whatsappLink(site.whatsapp);
  const ig = instagramLink(site.instagram);
  const year = new Date().getFullYear();
  return (
    <footer className="relative border-t border-white/10 pt-20 pb-10">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 md:grid-cols-12 md:px-8">
        <div className="md:col-span-5">
          <Link href="/" className="flex items-center gap-2.5">
            <PrismMark className="h-8 w-8" />
            <Wordmark company={site.company} />
          </Link>
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-[var(--muted)]">{site.about}</p>
        </div>
        <div className="md:col-span-3">
          <h3 className="text-xs font-semibold tracking-[0.2em] text-[var(--muted)] uppercase">Serviços</h3>
          <ul className="mt-4 space-y-2 text-sm">
            {SERVICES.map((s) => (
              <li key={s.key}>
                <Link href={`/orcamento?servico=${s.key}`} className="text-[var(--paper)]/80 transition hover:text-white">
                  {s.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="md:col-span-4">
          <h3 className="text-xs font-semibold tracking-[0.2em] text-[var(--muted)] uppercase">Fale com a gente</h3>
          <ul className="mt-4 space-y-2 text-sm text-[var(--paper)]/80">
            {wa && (
              <li>
                <a href={wa} target="_blank" rel="noopener" className="hover:text-white">WhatsApp {site.whatsapp}</a>
              </li>
            )}
            {site.email && (
              <li>
                <a href={`mailto:${site.email}`} className="hover:text-white">{site.email}</a>
              </li>
            )}
            {ig && (
              <li>
                <a href={ig} target="_blank" rel="noopener" className="hover:text-white">Instagram {site.instagram.startsWith("http") ? "" : `@${site.instagram.replace(/^@/, "")}`}</a>
              </li>
            )}
            {site.address && (
              <li>{site.mapsUrl ? <a href={site.mapsUrl} target="_blank" rel="noopener" className="hover:text-white">{site.address}</a> : site.address}</li>
            )}
            {site.hours && <li className="text-[var(--muted)]">{site.hours}</li>}
          </ul>
        </div>
      </div>
      <div className="mx-auto mt-16 flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 text-xs text-[var(--muted)] md:px-8">
        <span>© {year} {site.company}. Feito com luz, acrílico e paciência.</span>
        <Link href="/login" className="hover:text-white">Área da equipe</Link>
      </div>
    </footer>
  );
}
