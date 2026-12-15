"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { requireRole } from "@/lib/auth";

const s = (f: FormData, k: string) => {
  const v = String(f.get(k) ?? "").trim();
  return v === "" ? null : v;
};

export async function savePartner(_prev: { error?: string } | undefined, f: FormData) {
  await requireRole("ADMIN");
  const name = s(f, "name");
  if (!name) return { error: "Informe o nome do parceiro." };
  const pct = Number(f.get("commissionPercent") || 0);
  if (!(pct >= 0 && pct <= 50)) return { error: "A comissão deve ficar entre 0% e 50%." };
  const data = {
    name,
    kind: s(f, "kind"),
    document: s(f, "document"),
    phone: s(f, "phone"),
    email: s(f, "email"),
    pixKey: s(f, "pixKey"),
    commissionPercent: String(pct),
    notes: s(f, "notes"),
    active: f.get("active") === "on",
  };
  const id = Number(f.get("id") || 0);
  if (id) await db.update(schema.partners).set(data).where(eq(schema.partners.id, id));
  else await db.insert(schema.partners).values(data);
  revalidatePath("/parceiros");
  redirect("/parceiros");
}

export async function deletePartner(f: FormData) {
  await requireRole("ADMIN");
  const id = Number(f.get("id"));
  const [q] = await db.select({ id: schema.quotes.id }).from(schema.quotes).where(eq(schema.quotes.partnerId, id)).limit(1);
  if (q) redirect(`/parceiros/${id}?erro=possui-orcamentos`);
  await db.delete(schema.partners).where(eq(schema.partners.id, id));
  revalidatePath("/parceiros");
  redirect("/parceiros");
}
