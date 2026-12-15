"use server";

import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema } from "@/db";
import { requireRole } from "@/lib/auth";
import { collectionDrafts } from "@/lib/ai/ops-agents";
import { aiConfigured } from "@/lib/ai/run";
import { dateBR, todayISO } from "@/lib/format";

export async function runCollectionAgent(_prev: { error?: string } | undefined) {
  const user = await requireRole("ADMIN");
  if (!aiConfigured()) return { error: "A IA ainda não está ligada (Configurações → Agentes de IA)." };
  const [s] = await db.select({ name: schema.settings.companyName, pix: schema.settings.companyPixKey }).from(schema.settings);
  const r = await collectionDrafts(user.id, s?.name ?? "", s?.pix ?? null);
  if (r.status !== "OK") return { error: r.text };
  revalidatePath("/financeiro/cobranca");
  return {};
}

/** Anota nos títulos que o cliente foi cobrado (o envio em si é feito por você no WhatsApp). */
export async function markCharged(f: FormData) {
  await requireRole("ADMIN");
  const ids = String(f.get("ids") ?? "").split(",").map(Number).filter((n) => n > 0);
  if (!ids.length) return;
  const fe = schema.financialEntries;
  const rows = await db.select({ id: fe.id, notes: fe.notes }).from(fe).where(and(inArray(fe.id, ids), eq(fe.type, "RECEBER")));
  const note = `Cobrado por WhatsApp em ${dateBR(todayISO())}.`;
  for (const r of rows) await db.update(fe).set({ notes: [r.notes, note].filter(Boolean).join(" ") }).where(eq(fe.id, r.id));
  revalidatePath("/financeiro/cobranca");
}
