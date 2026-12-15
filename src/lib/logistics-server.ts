import { eq } from "drizzle-orm";
import { schema } from "../db";
import { issueMaterials, type Tx } from "./operations-server";

/** Entrega/instalação concluída → OP vai para "Entregue" (dá baixa nos insumos se ainda não deu). */
export async function markOrderDelivered(tx: Tx, opId: number, userId: number | null) {
  const [op] = await tx.select().from(schema.productionOrders).where(eq(schema.productionOrders.id, opId)).for("update");
  if (!op || op.status === "CANCELADO" || op.status === "ENTREGUE") return;
  await issueMaterials(tx, opId, userId);
  const now = new Date();
  await tx
    .update(schema.productionOrders)
    .set({ status: "ENTREGUE", startedAt: op.startedAt ?? now, finishedAt: op.finishedAt ?? now, deliveredAt: now, updatedAt: now })
    .where(eq(schema.productionOrders.id, opId));
}

/** Instalação saiu da oficina → OP em "Instalação" (se ela tiver esse passo e estiver pronta). */
export async function markOrderInstalling(tx: Tx, opId: number) {
  const [op] = await tx.select().from(schema.productionOrders).where(eq(schema.productionOrders.id, opId));
  if (op?.status === "PRONTO") await tx.update(schema.productionOrders).set({ status: "INSTALACAO", updatedAt: new Date() }).where(eq(schema.productionOrders.id, opId));
}
