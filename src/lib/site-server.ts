import "server-only";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { cache } from "react";
import { db, schema } from "@/db";
import { siteConfig } from "./site";

/** Empresa + textos do site (uma leitura por requisição). */
export const getSite = cache(async () => {
  const [s] = await db
    .select({
      companyName: schema.settings.companyName,
      companyPhone: schema.settings.companyPhone,
      companyEmail: schema.settings.companyEmail,
      companyAddress: schema.settings.companyAddress,
      siteConfig: schema.settings.siteConfig,
    })
    .from(schema.settings)
    .where(eq(schema.settings.id, 1));
  const cfg = siteConfig(s?.siteConfig);
  return {
    company: s?.companyName ?? "Prismatic Comunicação Visual",
    phone: s?.companyPhone ?? "",
    email: s?.companyEmail ?? "",
    address: s?.companyAddress ?? "",
    ...cfg,
    // sem WhatsApp próprio, usa o telefone da empresa
    whatsapp: cfg.whatsapp || s?.companyPhone || "",
  };
});
export type SiteData = Awaited<ReturnType<typeof getSite>>;

export type PortfolioCard = {
  id: number;
  slug: string;
  title: string;
  category: string;
  summary: string | null;
  location: string | null;
  year: number | null;
  accent: string;
  featured: boolean;
  demo: boolean;
  cover: number | null;
};

/** Trabalhos publicados, com o id da primeira foto (capa). */
export async function listPortfolio(opts: { featuredOnly?: boolean; limit?: number } = {}): Promise<PortfolioCard[]> {
  const p = schema.portfolioItems;
  const where = opts.featuredOnly ? and(eq(p.published, true), eq(p.featured, true)) : eq(p.published, true);
  const items = await db
    .select({ id: p.id, slug: p.slug, title: p.title, category: p.category, summary: p.summary, location: p.location, year: p.year, accent: p.accent, featured: p.featured, demo: p.demo })
    .from(p)
    .where(where)
    .orderBy(asc(p.position), desc(p.createdAt))
    .limit(opts.limit ?? 200);
  const covers = await coversFor(items.map((i) => i.id));
  return items.map((i) => ({ ...i, cover: covers.get(i.id) ?? null }));
}

async function coversFor(ids: number[]) {
  const map = new Map<number, number>();
  if (!ids.length) return map;
  const imgs = await db
    .select({ id: schema.portfolioImages.id, itemId: schema.portfolioImages.itemId })
    .from(schema.portfolioImages)
    .where(inArray(schema.portfolioImages.itemId, ids))
    .orderBy(asc(schema.portfolioImages.position), asc(schema.portfolioImages.id));
  for (const i of imgs) if (!map.has(i.itemId)) map.set(i.itemId, i.id);
  return map;
}

export async function getPortfolioItem(slug: string) {
  const [item] = await db.select().from(schema.portfolioItems).where(and(eq(schema.portfolioItems.slug, slug), eq(schema.portfolioItems.published, true)));
  if (!item) return null;
  const images = await db
    .select({ id: schema.portfolioImages.id, alt: schema.portfolioImages.alt })
    .from(schema.portfolioImages)
    .where(eq(schema.portfolioImages.itemId, item.id))
    .orderBy(asc(schema.portfolioImages.position), asc(schema.portfolioImages.id));
  return { ...item, images };
}

export const imageUrl = (id: number) => `/api/site/publico/imagem/${id}`;

/* ------------------------------------------------- limite de envios por visitante */

const hits = new Map<string, number[]>();
/** No máximo `max` pedidos por IP a cada `windowMs` (memória do servidor; basta para segurar robôs simples). */
export function allowSubmission(ip: string, max = 5, windowMs = 10 * 60 * 1000, now = Date.now()) {
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(ip, recent);
    return false;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
  return true;
}
