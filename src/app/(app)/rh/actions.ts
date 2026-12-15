"use server";

import { and, eq, isNotNull, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { requireRole } from "@/lib/auth";
import { payrollDueDate } from "@/lib/finance";
import { monthLabel, parseDecimal } from "@/lib/format";

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function saveEmployee(_prev: { error?: string } | undefined, f: FormData) {
  await requireRole("ADMIN");
  const id = Number(f.get("id") || 0);
  const name = str(f, "name");
  if (!name) return { error: "Informe o nome." };
  const hire = str(f, "hireDate");
  const v = {
    name,
    role: str(f, "role") || null,
    document: str(f, "document") || null,
    phone: str(f, "phone") || null,
    hireDate: ISO.test(hire) ? hire : null,
    monthlyPay: String(parseDecimal(f.get("monthlyPay")) ?? 0),
    chargesPercent: String(parseDecimal(f.get("chargesPercent")) ?? 0),
    hoursPerMonth: String(parseDecimal(f.get("hoursPerMonth")) || 220),
    payDay: Math.min(28, Math.max(1, Math.round(Number(f.get("payDay") || 5)))),
    active: f.get("active") === "on",
    notes: str(f, "notes") || null,
  };
  let savedId = id;
  if (id) await db.update(schema.employees).set(v).where(eq(schema.employees.id, id));
  else [{ id: savedId }] = await db.insert(schema.employees).values(v).returning({ id: schema.employees.id });
  revalidatePath("/rh", "layout");
  redirect(`/rh/${savedId}`);
}

/** Apontamento de horas (em uma OP, numa entrega/instalação ou avulso). */
export async function addTime(_prev: { error?: string; ok?: boolean } | undefined, f: FormData) {
  const user = await requireRole("ADMIN", "PRODUCAO");
  const employeeId = Number(f.get("employeeId") || 0);
  const date = str(f, "date");
  const hours = parseDecimal(f.get("hours"));
  const activity = str(f, "activity");
  if (!employeeId) return { error: "Escolha quem trabalhou." };
  if (!ISO.test(date)) return { error: "Informe a data." };
  if (hours == null || hours <= 0 || hours > 24) return { error: "Informe as horas (ex.: 1,5)." };
  if (!activity) return { error: "Escolha a atividade." };
  const productionOrderId = Number(f.get("productionOrderId") || 0) || null;
  const deliveryId = Number(f.get("deliveryId") || 0) || null;
  if (user.role !== "ADMIN" && !productionOrderId && !deliveryId) return { error: "Aponte as horas dentro de uma ordem de produção ou entrega." };
  await db.insert(schema.timeEntries).values({ employeeId, date, minutes: Math.round(hours * 60), activity, productionOrderId, deliveryId, notes: str(f, "notes") || null });
  revalidatePath("/rh", "layout");
  if (productionOrderId) revalidatePath(`/producao/${productionOrderId}`);
  if (deliveryId) revalidatePath(`/entregas/${deliveryId}`);
  return { ok: true };
}

export async function deleteTime(f: FormData) {
  const user = await requireRole("ADMIN", "PRODUCAO");
  // a Produção apaga só horas de ordem ou entrega; as avulsas são do gestor
  const linked = user.role === "ADMIN" ? undefined : or(isNotNull(schema.timeEntries.productionOrderId), isNotNull(schema.timeEntries.deliveryId));
  const [t] = await db.delete(schema.timeEntries).where(and(eq(schema.timeEntries.id, Number(f.get("id"))), linked)).returning();
  revalidatePath("/rh", "layout");
  if (t?.productionOrderId) revalidatePath(`/producao/${t.productionOrderId}`);
  if (t?.deliveryId) revalidatePath(`/entregas/${t.deliveryId}`);
}

/** Lança a folha do mês em Contas a pagar (uma por funcionário ativo; não duplica). */
export async function generatePayroll(f: FormData) {
  const user = await requireRole("ADMIN");
  const month = str(f, "month");
  if (!/^\d{4}-\d{2}$/.test(month)) return;
  const label = monthLabel(month);
  await db.transaction(async (tx) => {
    const list = await tx.select().from(schema.employees).where(eq(schema.employees.active, true));
    for (const e of list) {
      if (!(Number(e.monthlyPay) > 0)) continue;
      const description = `Folha ${label}: ${e.name}`;
      const [exists] = await tx
        .select({ id: schema.financialEntries.id })
        .from(schema.financialEntries)
        .where(and(eq(schema.financialEntries.employeeId, e.id), eq(schema.financialEntries.description, description)))
        .limit(1);
      if (exists) continue;
      await tx.insert(schema.financialEntries).values({
        type: "PAGAR",
        description,
        category: "Salários",
        amount: e.monthlyPay,
        dueDate: payrollDueDate(month, e.payDay),
        employeeId: e.id,
        notes: "Salário/valor combinado. Encargos (INSS, FGTS) entram como lançamentos próprios em Impostos.",
        createdById: user.id,
      });
    }
  });
  revalidatePath("/financeiro", "layout");
  revalidatePath("/rh", "layout");
  redirect(`/financeiro/titulos?tipo=PAGAR&mes=${payrollDueDate(month, 5).slice(0, 7)}`);
}
