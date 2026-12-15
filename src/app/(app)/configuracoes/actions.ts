"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema } from "@/db";
import { requireRole } from "@/lib/auth";
import { parseDecimal } from "@/lib/format";

export async function saveSettings(_prev: { ok?: boolean; error?: string } | undefined, f: FormData) {
  const user = await requireRole("ADMIN");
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
      companyPixKey: t("companyPixKey"),
      companyAddress: t("companyAddress"),
      companyZip: t("companyZip"),
      companyStateRegistration: t("companyStateRegistration"),
      companyMunicipalRegistration: t("companyMunicipalRegistration"),
      taxRegime: ["MEI", "SIMPLES", "PRESUMIDO", "REAL"].includes(String(f.get("taxRegime"))) ? String(f.get("taxRegime")) : "SIMPLES",
      machineHourCost: String(n("machineHourCost") ?? 0),
      laborHourCost: String(n("laborHourCost") ?? 0),
      wastePercent: String(n("wastePercent") ?? 0),
      marginPercent: String(margin),
      taxPercent: String(tax),
      commissionPercent: String(commission),
      operatorMaxDiscountPercent: String(Math.min(100, n("operatorMaxDiscountPercent") ?? 5)),
      quoteValidityDays: Math.round(n("quoteValidityDays") ?? 15),
      quoteTerms: t("quoteTerms"),
      ...(t("quoteEmailSubject") ? { quoteEmailSubject: t("quoteEmailSubject")!.slice(0, 200) } : {}),
      ...(t("quoteEmailBody") ? { quoteEmailBody: t("quoteEmailBody")! } : {}),
      costUpdateMode: ["MEDIO", "ULTIMO", "NAO"].includes(String(f.get("costUpdateMode"))) ? String(f.get("costUpdateMode")) : "MEDIO",
      downPaymentPercent: String(Math.min(100, Math.max(0, n("downPaymentPercent") ?? 50))),
      updatedAt: new Date(),
    })
    .where(eq(schema.settings.id, 1));
  revalidatePath("/", "layout");
  return { ok: true };
}
