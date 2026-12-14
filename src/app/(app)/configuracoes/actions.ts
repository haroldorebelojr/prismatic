"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { parseDecimal } from "@/lib/format";

export async function saveSettings(_prev: { ok?: boolean; error?: string } | undefined, f: FormData) {
  const user = await requireUser();
  if (user.role !== "ADMIN") return { error: "Somente administradores podem alterar as configurações." };
  const n = (k: string) => {
    const v = parseDecimal(f.get(k));
    return v == null || v < 0 ? null : v;
  };
  const margin = n("marginPercent") ?? 0;
  const tax = n("taxPercent") ?? 0;
  const commission = n("commissionPercent") ?? 0;
  if (margin + tax + commission >= 95) return { error: "Margem + impostos + comissão precisam somar menos de 95%." };
  const t = (k: string) => String(f.get(k) ?? "").trim() || null;
  await db
    .update(schema.settings)
    .set({
      companyName: t("companyName") ?? "Minha Empresa",
      companyDocument: t("companyDocument"),
      companyPhone: t("companyPhone"),
      companyEmail: t("companyEmail"),
      companyAddress: t("companyAddress"),
      machineHourCost: String(n("machineHourCost") ?? 0),
      laborHourCost: String(n("laborHourCost") ?? 0),
      wastePercent: String(n("wastePercent") ?? 0),
      marginPercent: String(margin),
      taxPercent: String(tax),
      commissionPercent: String(commission),
      quoteValidityDays: Math.round(n("quoteValidityDays") ?? 15),
      quoteTerms: t("quoteTerms"),
      costUpdateMode: ["MEDIO", "ULTIMO", "NAO"].includes(String(f.get("costUpdateMode"))) ? String(f.get("costUpdateMode")) : "MEDIO",
      updatedAt: new Date(),
    })
    .where(eq(schema.settings.id, 1));
  revalidatePath("/", "layout");
  return { ok: true };
}
