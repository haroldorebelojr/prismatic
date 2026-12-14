import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { Badge, PageHeader } from "@/components/ui";
import { dateBR, money, number, PURCHASE_STATUS_COLOR, PURCHASE_STATUS_LABEL, UNIT_LABEL } from "@/lib/format";
import { deletePurchase, setPurchaseStatus } from "../actions";
import { ReceiveForm } from "./receive-form";

export default async function PurchasePage({ params }: PageProps<"/compras/[id]">) {
  const { id } = await params;
  const [row] = await db
    .select({ p: schema.purchaseOrders, s: schema.suppliers })
    .from(schema.purchaseOrders)
    .innerJoin(schema.suppliers, eq(schema.suppliers.id, schema.purchaseOrders.supplierId))
    .where(eq(schema.purchaseOrders.id, Number(id)));
  if (!row) notFound();
  const { p, s } = row;
  const items = await db
    .select({ i: schema.purchaseOrderItems, name: schema.materials.name, unit: schema.materials.unit })
    .from(schema.purchaseOrderItems)
    .innerJoin(schema.materials, eq(schema.materials.id, schema.purchaseOrderItems.materialId))
    .where(eq(schema.purchaseOrderItems.purchaseOrderId, p.id))
    .orderBy(schema.purchaseOrderItems.id);
  const statusBtn = (status: string, label: string, primary = false) => (
    <form action={setPurchaseStatus}>
      <input type="hidden" name="id" value={p.id} />
      <input type="hidden" name="status" value={status} />
      <button className={primary ? "btn-primary" : "btn-secondary"}>{label}</button>
    </form>
  );
  return (
    <>
      <PageHeader
        title={`Pedido de compra ${p.number}`}
        subtitle={<><Badge label={PURCHASE_STATUS_LABEL[p.status]} color={PURCHASE_STATUS_COLOR[p.status]} /> <Link href={`/fornecedores/${s.id}`} className="ml-2 text-indigo-700 hover:underline">{s.name}</Link></>}
        actions={
          <>
            <Link href={`/compras/${p.id}/imprimir`} className="btn-secondary">Imprimir / enviar</Link>
            {p.status === "RASCUNHO" && <Link href={`/compras/${p.id}/editar`} className="btn-primary">Editar</Link>}
          </>
        }
      />
      <div className="mb-6 grid gap-4 text-sm md:grid-cols-4">
        <div className="card p-4"><div className="text-xs text-slate-500">Contato</div>{s.contactName} {s.phone}</div>
        <div className="card p-4"><div className="text-xs text-slate-500">Previsão de entrega</div>{dateBR(p.expectedDate) || "—"}</div>
        <div className="card p-4"><div className="text-xs text-slate-500">Frete</div>{money(p.freight)}</div>
        <div className="card p-4"><div className="text-xs text-slate-500">Total</div><div className="text-lg font-semibold">{money(p.total)}</div></div>
      </div>
      <div className="card mb-6 overflow-x-auto">
        <table className="table">
          <thead><tr><th>Insumo</th><th className="text-right">Pedido</th><th className="text-right">Recebido</th><th className="text-right">Preço un.</th><th className="text-right">Total</th></tr></thead>
          <tbody>
            {items.map(({ i, name, unit }) => (
              <tr key={i.id}>
                <td><Link href={`/estoque/${i.materialId}`} className="hover:underline">{name}</Link></td>
                <td className="text-right">{number(i.quantity)} {UNIT_LABEL[unit]}</td>
                <td className={`text-right ${Number(i.receivedQty) >= Number(i.quantity) ? "text-emerald-700" : ""}`}>{number(i.receivedQty)}</td>
                <td className="text-right">{money(i.unitCost)}</td>
                <td className="text-right font-medium">{money(Number(i.quantity) * Number(i.unitCost))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {p.notes && <div className="card mb-6 whitespace-pre-line p-4 text-sm">{p.notes}</div>}
      {["ENVIADO", "PARCIAL"].includes(p.status) && (
        <div className="mb-6">
          <ReceiveForm id={p.id} items={items.map(({ i, name, unit }) => ({ id: i.id, name, unit, quantity: Number(i.quantity), receivedQty: Number(i.receivedQty), unitCost: Number(i.unitCost) }))} />
        </div>
      )}
      <div className="card flex flex-wrap items-center gap-2 p-4">
        {p.status === "RASCUNHO" && statusBtn("ENVIADO", "Marcar como enviado ao fornecedor", true)}
        {p.status === "ENVIADO" && statusBtn("RASCUNHO", "Voltar para rascunho")}
        {p.status === "PARCIAL" && statusBtn("RECEBIDO", "Encerrar (o resto não vem)")}
        {["RASCUNHO", "ENVIADO"].includes(p.status) && statusBtn("CANCELADO", "Cancelar pedido")}
        <span className="flex-1" />
        {p.status === "RASCUNHO" && (
          <form action={deletePurchase}><input type="hidden" name="id" value={p.id} /><button className="btn-danger">Excluir</button></form>
        )}
      </div>
    </>
  );
}
