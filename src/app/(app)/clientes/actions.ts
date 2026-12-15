"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { requireRole } from "@/lib/auth";
import { onlyDigits, validDocument } from "@/lib/fiscal";

const s = (f: FormData, k: string) => {
  const v = String(f.get(k) ?? "").trim();
  return v === "" ? null : v;
};

function parse(f: FormData) {
  const name = s(f, "name");
  if (!name) return { error: "Informe o nome do cliente." } as const;
  const doc = onlyDigits(s(f, "document"));
  if ((doc.length === 11 || doc.length === 14) && !validDocument(doc)) return { error: "CPF/CNPJ com dígito errado. Confira (a nota fiscal recusa)." } as const;
  return {
    data: {
      name,
      document: s(f, "document"),
      contactName: s(f, "contactName"),
      email: s(f, "email"),
      phone: s(f, "phone"),
      address: s(f, "address"),
      city: s(f, "city"),
      state: s(f, "state")?.toUpperCase().slice(0, 2) ?? null,
      zipCode: s(f, "zipCode"),
      stateRegistration: s(f, "stateRegistration"),
      municipalRegistration: s(f, "municipalRegistration"),
      notes: s(f, "notes"),
    },
  } as const;
}

export async function saveCustomer(_prev: { error?: string } | undefined, f: FormData) {
  await requireRole("ADMIN", "VENDAS");
  const parsed = parse(f);
  if ("error" in parsed) return { error: parsed.error };
  const id = Number(f.get("id") || 0);
  let savedId = id;
  if (id) {
    await db.update(schema.customers).set(parsed.data).where(eq(schema.customers.id, id));
  } else {
    const [row] = await db.insert(schema.customers).values(parsed.data).returning({ id: schema.customers.id });
    savedId = row.id;
  }
  revalidatePath("/clientes");
  const back = String(f.get("returnTo") ?? "");
  redirect(back.startsWith("/") ? back.replace("{id}", String(savedId)) : `/clientes/${savedId}`);
}

export async function deleteCustomer(f: FormData) {
  await requireRole("ADMIN", "VENDAS");
  const id = Number(f.get("id"));
  const [hasQuote] = await db.select({ id: schema.quotes.id }).from(schema.quotes).where(eq(schema.quotes.customerId, id)).limit(1);
  if (hasQuote) redirect(`/clientes/${id}?erro=possui-orcamentos`);
  await db.delete(schema.customers).where(eq(schema.customers.id, id));
  revalidatePath("/clientes");
  redirect("/clientes");
}
