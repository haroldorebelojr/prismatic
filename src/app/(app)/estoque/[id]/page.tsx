import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { Badge, PageHeader } from "@/components/ui";
import { dateBR, money, MOVEMENT_LABEL, number, STOCK_STATUS_COLOR, STOCK_STATUS_LABEL, UNIT_LABEL } from "@/lib/format";
import { requireUser } from "@/lib/auth";
import { isManager } from "@/lib/permissions";
import { STOCK_STATUS } from "@/lib/operations";
import { stockRows } from "@/lib/operations-server";
import { MovementForm } from "./movement-form";

export default async function MaterialStockPage({ params }: PageProps<"/estoque/[id]">) {
  const { id } = await params;
  const manager = isManager((await requireUser()).role);
  const [m] = await db.select().from(schema.materials).where(eq(schema.materials.id, Number(id)));
  if (!m) notFound();
  const sm = schema.stockMovements;
  const [moves, rows] = await Promise.all([
    db
      .select({ mv: sm, user: schema.users.name, po: schema.purchaseOrders.number, op: schema.productionOrders.number })
      .from(sm)
      .leftJoin(schema.users, eq(schema.users.id, sm.userId))
      .leftJoin(schema.purchaseOrders, eq(schema.purchaseOrders.id, sm.purchaseOrderId))
      .leftJoin(schema.productionOrders, eq(schema.productionOrders.id, sm.productionOrderId))
      .where(eq(sm.materialId, m.id))
      .orderBy(desc(sm.createdAt), desc(sm.id))
      .limit(200),
    stockRows([m.id]),
  ]);
  const r = rows.get(m.id)!;
  const st = STOCK_STATUS(r);
  const u = UNIT_LABEL[m.unit];
  const cards = [
    { label: "Em estoque", value: `${number(r.stock)} ${u}` },
    { label: "Reservado para produção", value: `${number(r.reserved)} ${u}` },
    { label: "Disponível", value: `${number(r.stock - r.reserved)} ${u}` },
    { label: "A caminho (compras)", value: `${number(r.onOrder)} ${u}` },
    { label: "Mínimo", value: `${number(r.min)} ${u}` },
    { label: "Custo atual", value: `${money(m.unitCost)}/${u}` },
  ];
  return (
    <>
      <PageHeader
        title={m.name}
        subtitle={<><Badge label={STOCK_STATUS_LABEL[st]} color={STOCK_STATUS_COLOR[st]} /> <span className="ml-2">{m.category}</span></>}
        actions={<><Link href="/estoque" className="btn-secondary">← Estoque</Link><Link href={`/insumos/${m.id}`} className="btn-secondary">Cadastro do insumo</Link></>}
      />
      <div className="mb-6 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {cards.map((c) => (
          <div key={c.label} className="card p-4"><div className="text-xs text-slate-500">{c.label}</div><div className="font-semibold">{c.value}</div></div>
        ))}
      </div>
      <MovementForm materialId={m.id} unit={u} current={r.stock} />
      <div className="card mt-6 overflow-x-auto">
        <h2 className="p-4 font-semibold">Histórico</h2>
        <table className="table">
          <thead><tr><th>Data</th><th>Movimento</th><th className="text-right">Quantidade</th><th className="text-right">Saldo</th><th className="text-right">Custo</th><th>Origem / observação</th><th>Quem</th></tr></thead>
          <tbody>
            {moves.map(({ mv, user, po, op }) => {
              const q = Number(mv.quantity);
              return (
                <tr key={mv.id}>
                  <td className="whitespace-nowrap text-slate-500">{dateBR(mv.createdAt)}</td>
                  <td>{MOVEMENT_LABEL[mv.kind]}</td>
                  <td className={`text-right font-medium ${q < 0 ? "text-rose-700" : "text-emerald-700"}`}>{q > 0 ? "+" : ""}{number(q)}</td>
                  <td className="text-right">{number(mv.balanceAfter)}</td>
                  <td className="text-right text-slate-500">{mv.unitCost ? money(mv.unitCost) : ""}</td>
                  <td className="text-slate-600">
                    {po && mv.purchaseOrderId && (manager ? <Link href={`/compras/${mv.purchaseOrderId}`} className="mr-1 text-indigo-700 hover:underline">Compra {po}</Link> : <span className="mr-1">Compra {po}</span>)}
                    {op && mv.productionOrderId && <Link href={`/producao/${mv.productionOrderId}`} className="mr-1 text-indigo-700 hover:underline">OP {op}</Link>}
                    {mv.note}
                  </td>
                  <td className="text-slate-500">{user}</td>
                </tr>
              );
            })}
            {moves.length === 0 && <tr><td colSpan={7} className="text-slate-500">Nenhum movimento ainda.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
