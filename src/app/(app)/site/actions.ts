"use server";

import { and, eq, ilike, or, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { requireRole } from "@/lib/auth";
import { isServiceKey, LEAD_STATUS, leadSummary, SERVICE_BY_KEY, SERVICE_KEYS, SITE_DEFAULTS, slugify, type SiteConfig } from "@/lib/site";
import { copyUpload, isImage, removeUpload, saveUpload } from "@/lib/uploads";

const s = (f: FormData, k: string) => {
  const v = String(f.get(k) ?? "").trim();
  return v === "" ? null : v;
};

/* ------------------------------------------------------------------ pedidos */

export async function setLeadStatus(f: FormData) {
  await requireRole("ADMIN");
  const id = Number(f.get("id"));
  const status = String(f.get("status"));
  if (!(LEAD_STATUS as readonly string[]).includes(status)) return;
  await db.update(schema.siteLeads).set({ status, updatedAt: new Date() }).where(eq(schema.siteLeads.id, id));
  revalidatePath("/site");
  revalidatePath(`/site/pedidos/${id}`);
}

export async function saveLeadNotes(f: FormData) {
  await requireRole("ADMIN");
  const id = Number(f.get("id"));
  await db.update(schema.siteLeads).set({ internalNotes: s(f, "internalNotes"), updatedAt: new Date() }).where(eq(schema.siteLeads.id, id));
  revalidatePath(`/site/pedidos/${id}`);
}

export async function deleteLead(f: FormData) {
  await requireRole("ADMIN");
  const id = Number(f.get("id"));
  const files = await db.select({ storedName: schema.siteLeadFiles.storedName }).from(schema.siteLeadFiles).where(eq(schema.siteLeadFiles.leadId, id));
  await db.delete(schema.siteLeads).where(eq(schema.siteLeads.id, id));
  for (const x of files) await removeUpload(x.storedName);
  revalidatePath("/site");
  redirect("/site");
}

/**
 * Transforma o pedido em cliente (acha pelo e-mail ou telefone, ou cria) e num orçamento em rascunho
 * com o resumo do pedido nas anotações internas e os arquivos do visitante como anexos.
 */
export async function convertLead(f: FormData) {
  const user = await requireRole("ADMIN");
  const id = Number(f.get("id"));
  const [lead] = await db.select().from(schema.siteLeads).where(eq(schema.siteLeads.id, id));
  if (!lead) redirect("/site");
  if (lead.quoteId) redirect(`/orcamentos/${lead.quoteId}`);

  const files = await db.select().from(schema.siteLeadFiles).where(eq(schema.siteLeadFiles.leadId, id));
  const copies: { fileName: string; storedName: string; mime: string; size: number }[] = [];
  for (const x of files) {
    try {
      copies.push({ fileName: x.fileName, storedName: await copyUpload(x.storedName), mime: x.mime, size: x.size });
    } catch {
      // arquivo sumiu do servidor: segue sem ele
    }
  }

  const quoteId = await db.transaction(async (tx) => {
    const c = schema.customers;
    const digits = lead.phone?.replace(/\D/g, "") ?? "";
    const match = [];
    if (lead.email) match.push(ilike(c.email, lead.email));
    if (digits.length >= 10) match.push(sql`regexp_replace(coalesce(${c.phone}, ''), '\\D', '', 'g') = ${digits}`);
    let customerId = lead.customerId;
    if (!customerId && match.length) {
      const [found] = await tx.select({ id: c.id }).from(c).where(or(...match)).limit(1);
      customerId = found?.id ?? null;
    }
    if (!customerId) {
      const [created] = await tx
        .insert(c)
        .values({
          name: lead.company || lead.name,
          contactName: lead.company ? lead.name : null,
          email: lead.email,
          phone: lead.phone,
          city: lead.city?.replace(/\s*[-/]\s*[A-Za-z]{2}$/, "") || null,
          state: lead.city?.match(/[-/]\s*([A-Za-z]{2})$/)?.[1]?.toUpperCase() ?? null,
          notes: `Veio pelo site (pedido #${lead.id}).`,
        })
        .returning({ id: c.id });
      customerId = created.id;
    }
    const serviceName = isServiceKey(lead.service) ? SERVICE_BY_KEY[lead.service].name : lead.service;
    const [{ next }] = await tx.select({ next: sql<number>`coalesce(max(${schema.quotes.number}), 1000) + 1` }).from(schema.quotes);
    const [q] = await tx
      .insert(schema.quotes)
      .values({
        number: next,
        customerId,
        title: `${serviceName}${lead.company ? ` · ${lead.company}` : ""}`.slice(0, 200),
        internalNotes: `Pedido #${lead.id} do site\n\n${leadSummary(lead)}`,
        createdById: user.id,
      })
      .returning({ id: schema.quotes.id });
    if (copies.length) await tx.insert(schema.quoteAttachments).values(copies.map((x) => ({ ...x, quoteId: q.id, note: "Enviado pelo site", userId: user.id })));
    await tx.update(schema.siteLeads).set({ status: "ORCADO", customerId, quoteId: q.id, updatedAt: new Date() }).where(eq(schema.siteLeads.id, id));
    return q.id;
  });
  revalidatePath("/site");
  redirect(`/orcamentos/${quoteId}`);
}

/* ------------------------------------------------------------------ portfólio */

export async function savePortfolioItem(_prev: { error?: string } | undefined, f: FormData) {
  await requireRole("ADMIN");
  const title = s(f, "title");
  if (!title) return { error: "Dê um título ao trabalho." };
  const category = String(f.get("category"));
  if (!(SERVICE_KEYS as readonly string[]).includes(category)) return { error: "Escolha a categoria." };
  const yearRaw = s(f, "year");
  const year = yearRaw ? Number(yearRaw) : null;
  if (year != null && !(Number.isInteger(year) && year > 1980 && year < 2100)) return { error: "Ano inválido." };
  const accent = /^#[0-9a-f]{6}$/i.test(String(f.get("accent"))) ? String(f.get("accent")) : "#ff3d9a";
  const id = Number(f.get("id") || 0);

  // endereço do trabalho no site: único
  const base = slugify(s(f, "slug") ?? title);
  let slug = base;
  for (let n = 2; ; n++) {
    const [clash] = await db.select({ id: schema.portfolioItems.id }).from(schema.portfolioItems).where(eq(schema.portfolioItems.slug, slug));
    if (!clash || clash.id === id) break;
    slug = `${base}-${n}`;
  }

  const data = {
    title,
    slug,
    category,
    summary: s(f, "summary"),
    description: s(f, "description"),
    client: s(f, "client"),
    location: s(f, "location"),
    year,
    accent,
    featured: f.get("featured") === "on",
    published: f.get("published") === "on",
    position: Number(f.get("position") || 0) || 0,
    updatedAt: new Date(),
  };
  let saved = id;
  if (id) await db.update(schema.portfolioItems).set({ ...data, demo: false }).where(eq(schema.portfolioItems.id, id));
  else [{ id: saved }] = await db.insert(schema.portfolioItems).values(data).returning({ id: schema.portfolioItems.id });
  revalidatePath("/site/portfolio");
  redirect(`/site/portfolio/${saved}?salvo=1`);
}

export async function deletePortfolioItem(f: FormData) {
  await requireRole("ADMIN");
  const id = Number(f.get("id"));
  const imgs = await db.select({ storedName: schema.portfolioImages.storedName }).from(schema.portfolioImages).where(eq(schema.portfolioImages.itemId, id));
  await db.delete(schema.portfolioItems).where(eq(schema.portfolioItems.id, id));
  for (const i of imgs) await removeUpload(i.storedName);
  revalidatePath("/site/portfolio");
  redirect("/site/portfolio");
}

export async function uploadPortfolioImages(_prev: { error?: string } | undefined, f: FormData) {
  await requireRole("ADMIN");
  const itemId = Number(f.get("itemId"));
  const files = f.getAll("images").filter((x): x is File => x instanceof File && x.size > 0);
  if (!files.length) return { error: "Escolha uma ou mais fotos." };
  for (const file of files) {
    if (!isImage(file.type)) return { error: `"${file.name}" não é JPG, PNG, WebP ou GIF.` };
    if (file.size > 20 * 1024 * 1024) return { error: `"${file.name}" passa de 20 MB.` };
  }
  const [{ max }] = await db.select({ max: sql<number>`coalesce(max(${schema.portfolioImages.position}), -1)::int` }).from(schema.portfolioImages).where(eq(schema.portfolioImages.itemId, itemId));
  let pos = max + 1;
  for (const file of files) {
    const storedName = await saveUpload(file);
    await db.insert(schema.portfolioImages).values({ itemId, storedName, mime: file.type, size: file.size, position: pos++ });
  }
  await db.update(schema.portfolioItems).set({ demo: false, updatedAt: new Date() }).where(eq(schema.portfolioItems.id, itemId));
  revalidatePath(`/site/portfolio/${itemId}`);
  return {};
}

export async function deletePortfolioImage(f: FormData) {
  await requireRole("ADMIN");
  const id = Number(f.get("id"));
  const [img] = await db.delete(schema.portfolioImages).where(eq(schema.portfolioImages.id, id)).returning();
  if (img) {
    await removeUpload(img.storedName);
    revalidatePath(`/site/portfolio/${img.itemId}`);
  }
}

/** Põe a foto como capa (primeira). */
export async function makeCover(f: FormData) {
  await requireRole("ADMIN");
  const id = Number(f.get("id"));
  const [img] = await db.select().from(schema.portfolioImages).where(eq(schema.portfolioImages.id, id));
  if (!img) return;
  const [{ min }] = await db.select({ min: sql<number>`coalesce(min(${schema.portfolioImages.position}), 0)::int` }).from(schema.portfolioImages).where(eq(schema.portfolioImages.itemId, img.itemId));
  await db.update(schema.portfolioImages).set({ position: min - 1 }).where(and(eq(schema.portfolioImages.id, id)));
  revalidatePath(`/site/portfolio/${img.itemId}`);
}

/* ------------------------------------------------------------------ textos */

export async function saveSiteConfig(_prev: { error?: string; ok?: boolean } | undefined, f: FormData) {
  await requireRole("ADMIN");
  const cfg: Partial<SiteConfig> = {};
  for (const k of Object.keys(SITE_DEFAULTS) as (keyof SiteConfig)[]) {
    const v = String(f.get(k) ?? "").trim();
    if (v.length > 2000) return { error: "Algum texto ficou longo demais." };
    cfg[k] = v;
  }
  if (!cfg.headline) return { error: "A frase principal não pode ficar vazia." };
  if (cfg.mapsUrl && !/^https:\/\//.test(cfg.mapsUrl)) return { error: "O link do mapa deve começar com https://" };
  await db.update(schema.settings).set({ siteConfig: cfg, updatedAt: new Date() }).where(eq(schema.settings.id, 1));
  revalidatePath("/site/textos");
  return { ok: true };
}
