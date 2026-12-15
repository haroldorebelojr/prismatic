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

export async function saveSupplier(_prev: { error?: string } | undefined, f: FormData) {
  await requireRole("ADMIN");
  const name = s(f, "name");
  if (!name) return { error: "Informe o nome do fornecedor." };
  const data = {
    name,
    document: s(f, "document"),
    contactName: s(f, "contactName"),
    phone: s(f, "phone"),
    email: s(f, "email"),
    city: s(f, "city"),
    supplies: s(f, "supplies"),
    leadTimeDays: Math.max(0, Math.round(Number(f.get("leadTimeDays") || 0))),
    notes: s(f, "notes"),
    active: f.get("active") === "on",
  };
  const id = Number(f.get("id") || 0);
  if (id) await db.update(schema.suppliers).set(data).where(eq(schema.suppliers.id, id));
  else await db.insert(schema.suppliers).values(data);
  revalidatePath("/fornecedores");
  redirect("/fornecedores");
}

export async function deleteSupplier(f: FormData) {
  await requireRole("ADMIN");
  const id = Number(f.get("id"));
  const [po] = await db.select({ id: schema.purchaseOrders.id }).from(schema.purchaseOrders).where(eq(schema.purchaseOrders.supplierId, id)).limit(1);
  if (po) redirect(`/fornecedores/${id}?erro=possui-pedidos`);
  await db.delete(schema.suppliers).where(eq(schema.suppliers.id, id));
  revalidatePath("/fornecedores");
  redirect("/fornecedores");
}
