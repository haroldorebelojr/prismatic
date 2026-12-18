"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { requireRole } from "@/lib/auth";
import { markOrderDelivered, markOrderInstalling } from "@/lib/logistics-server";

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
type Kind = (typeof schema.deliveryKind.enumValues)[number];

function refresh(id?: number) {
  revalidatePath("/entregas", "layout");
  revalidatePath("/producao", "layout");
  revalidatePath("/painel");
  if (id) revalidatePath(`/entregas/${id}`);
}

function readForm(f: FormData) {
  const kind = (schema.deliveryKind.enumValues as readonly string[]).includes(str(f, "kind")) ? (str(f, "kind") as Kind) : "ENTREGA";
  const time = str(f, "time");
  return {
    kind,
    customerId: Number(f.get("customerId") || 0),
    productionOrderId: Number(f.get("productionOrderId") || 0) || null,
    date: str(f, "date"),
    time: /^\d{2}:\d{2}$/.test(time) ? time : null,
    address: str(f, "address") || null,
    contact: str(f, "contact") || null,
    vehicle: str(f, "vehicle") || null,
    team: f.getAll("team").map(Number).filter((n) => n > 0),
    notes: str(f, "notes") || null,
  };
}

export async function saveDelivery(_prev: { error?: string } | undefined, f: FormData) {
  await requireRole("ADMIN", "PRODUCAO");
  const id = Number(f.get("id") || 0);
  const v = readForm(f);
  if (!v.customerId) return { error: "Escolha o cliente." };
  if (!ISO.test(v.date)) return { error: "Informe a data." };
  let savedId = id;
  if (id) await db.update(schema.deliveries).set(v).where(eq(schema.deliveries.id, id));
  else [{ id: savedId }] = await db.insert(schema.deliveries).values(v).returning({ id: schema.deliveries.id });
  refresh(savedId);
  redirect(`/entregas/${savedId}`);
}

/** Saiu da oficina. Se for instalação de uma OP pronta, a OP passa para "Instalação". */
export async function startRoute(f: FormData) {
  await requireRole("ADMIN", "PRODUCAO");
  const id = Number(f.get("id"));
  await db.transaction(async (tx) => {
    const [d] = await tx.update(schema.deliveries).set({ status: "EM_ROTA" }).where(eq(schema.deliveries.id, id)).returning();
    if (d?.productionOrderId && d.kind === "INSTALACAO") await markOrderInstalling(tx, d.productionOrderId);
  });
  refresh(id);
}

/** Concluída: registra quem recebeu. Entrega/instalação de OP → OP "Entregue". */
export async function completeDelivery(_prev: { error?: string } | undefined, f: FormData) {
  const user = await requireRole("ADMIN", "PRODUCAO");
  const id = Number(f.get("id"));
  const receivedBy = str(f, "receivedBy");
  if (!receivedBy) return { error: "Quem recebeu? (nome de quem conferiu o serviço)" };
  await db.transaction(async (tx) => {
    const [d] = await tx
      .update(schema.deliveries)
      .set({ status: "CONCLUIDA", receivedBy, completedAt: new Date(), notes: str(f, "notes") || undefined })
      .where(eq(schema.deliveries.id, id))
      .returning();
    if (d?.productionOrderId && (d.kind === "ENTREGA" || d.kind === "INSTALACAO" || d.kind === "RETIRADA")) await markOrderDelivered(tx, d.productionOrderId, user.id);
  });
  refresh(id);
  return { ok: true };
}

export async function setDeliveryStatus(f: FormData) {
  await requireRole("ADMIN", "PRODUCAO");
  const id = Number(f.get("id"));
  const to = str(f, "to");
  if (to !== "AGENDADA" && to !== "CANCELADA") return;
  await db.update(schema.deliveries).set({ status: to, completedAt: null }).where(eq(schema.deliveries.id, id));
  refresh(id);
}
