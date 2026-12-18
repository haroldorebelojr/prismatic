"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { requireRole } from "@/lib/auth";
import { addMonths, splitInstallments } from "@/lib/finance";
import { deletePayment, registerPayment } from "@/lib/finance-server";
import { parseDecimal, todayISO } from "@/lib/format";

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

function refresh(id?: number) {
  revalidatePath("/financeiro", "layout");
  revalidatePath("/painel");
  if (id) revalidatePath(`/financeiro/${id}`);
}

/** Lançamento manual: parcelado (divide o valor) ou repetido todo mês (mesmo valor). */
export async function createEntry(_prev: { error?: string } | undefined, f: FormData) {
  const user = await requireRole("ADMIN");
  const type = str(f, "type") === "RECEBER" ? "RECEBER" : "PAGAR";
  const description = str(f, "description");
  const category = str(f, "category");
  const amount = parseDecimal(f.get("amount"));
  const dueDate = str(f, "dueDate");
  const times = Math.min(60, Math.max(1, Math.round(Number(f.get("times") || 1))));
  const mode = str(f, "mode"); // PARCELAS | MENSAL
  if (!description) return { error: "Descreva o lançamento." };
  if (!category) return { error: "Escolha a categoria." };
  if (amount == null || amount <= 0) return { error: "Informe o valor." };
  if (!ISO.test(dueDate)) return { error: "Informe o vencimento." };
  const values = mode === "MENSAL" ? Array.from({ length: times }, () => amount) : splitInstallments(amount, times);
  const paidNow = f.get("paidNow") === "on";
  const accountId = Number(f.get("accountId") || 0);
  if (paidNow && !accountId) return { error: "Escolha a conta do pagamento." };
  await db.transaction(async (tx) => {
    const rows = await tx
      .insert(schema.financialEntries)
      .values(
        values.map((v, i) => ({
          type: type as "PAGAR",
          description: times > 1 ? `${description} (${i + 1}/${times})` : description,
          category,
          amount: String(v),
          dueDate: addMonths(dueDate, i),
          installment: i + 1,
          installments: times,
          customerId: Number(f.get("customerId") || 0) || null,
          supplierId: Number(f.get("supplierId") || 0) || null,
          employeeId: Number(f.get("employeeId") || 0) || null,
          notes: str(f, "notes") || null,
          createdById: user.id,
        })),
      )
      .returning({ id: schema.financialEntries.id, amount: schema.financialEntries.amount, dueDate: schema.financialEntries.dueDate });
    if (paidNow) await registerPayment(tx, rows[0].id, { accountId, date: rows[0].dueDate, amount: Number(rows[0].amount), method: str(f, "method") || "PIX", userId: user.id });
  });
  refresh();
  redirect(`/financeiro/titulos?tipo=${type}`);
}

export async function payEntry(_prev: { error?: string; ok?: boolean } | undefined, f: FormData) {
  const user = await requireRole("ADMIN");
  const id = Number(f.get("id"));
  const amount = parseDecimal(f.get("amount"));
  const date = str(f, "date") || todayISO();
  const accountId = Number(f.get("accountId") || 0);
  if (!accountId) return { error: "Escolha a conta." };
  if (amount == null || amount <= 0) return { error: "Informe o valor." };
  try {
    await db.transaction((tx) => registerPayment(tx, id, { accountId, date, amount, method: str(f, "method") || "PIX", userId: user.id }));
  } catch (e) {
    return { error: (e as Error).message };
  }
  refresh(id);
  return { ok: true };
}

export async function undoPayment(f: FormData) {
  await requireRole("ADMIN");
  const entryId = await db.transaction((tx) => deletePayment(tx, Number(f.get("paymentId"))));
  refresh(entryId);
}

export async function updateEntry(f: FormData) {
  await requireRole("ADMIN");
  const id = Number(f.get("id"));
  const amount = parseDecimal(f.get("amount"));
  const dueDate = str(f, "dueDate");
  await db
    .update(schema.financialEntries)
    .set({
      description: str(f, "description") || undefined,
      category: str(f, "category") || undefined,
      amount: amount != null && amount > 0 ? String(amount) : undefined,
      dueDate: ISO.test(dueDate) ? dueDate : undefined,
      notes: str(f, "notes") || null,
    })
    .where(and(eq(schema.financialEntries.id, id), eq(schema.financialEntries.status, "ABERTO")));
  refresh(id);
}

export async function cancelEntry(f: FormData) {
  await requireRole("ADMIN");
  const id = Number(f.get("id"));
  await db.update(schema.financialEntries).set({ status: "CANCELADO" }).where(and(eq(schema.financialEntries.id, id), eq(schema.financialEntries.status, "ABERTO")));
  refresh(id);
}

export async function saveAccount(f: FormData) {
  await requireRole("ADMIN");
  const id = Number(f.get("id") || 0);
  const name = str(f, "name");
  if (!name) return;
  const data = {
    name,
    kind: (["CAIXA", "BANCO", "CARTAO"].includes(str(f, "kind")) ? str(f, "kind") : "BANCO") as "BANCO",
    openingBalance: String(parseDecimal(f.get("openingBalance")) ?? 0),
    active: f.get("active") === "on",
  };
  if (id) await db.update(schema.financialAccounts).set(data).where(eq(schema.financialAccounts.id, id));
  else await db.insert(schema.financialAccounts).values(data);
  refresh();
}
