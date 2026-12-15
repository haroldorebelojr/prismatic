import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, PageHeader } from "@/components/ui";
import { dateBR, number, PRODUCT_TYPE_LABEL, PRODUCTION_FLOW, PRODUCTION_STATUS_COLOR, PRODUCTION_STATUS_LABEL, todayISO, UNIT_LABEL } from "@/lib/format";
import { requireUser } from "@/lib/auth";
import { isManager } from "@/lib/permissions";
import { stockRows } from "@/lib/operations-server";
import { neighborStages } from "@/lib/production-flow";
import { cancelProduction, issueNow, moveProduction, toggleItemDone, updateProduction } from "../actions";
import { listOrders } from "../queries";
import { TimeEntries } from "../../rh/time-entries";
import { Attachments } from "@/components/attachments";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { dateBR as fmtDate, DELIVERY_KIND_LABEL, DELIVERY_STATUS_COLOR, DELIVERY_STATUS_LABEL } from "@/lib/format";

const hours = (min: number) => `${(Math.round((min / 60) * 10) / 10).toLocaleString("pt-BR")} h`;

export default async function ProductionOrderPage({ params }: PageProps<"/producao/[id]">) {
  const { id } = await params;
  const { role } = await requireUser();
  const manager = isManager(role);
  const order = (await listOrders([...PRODUCTION_FLOW, "CANCELADO"])).find((x) => x.o.id === Number(id));
  if (!order) notFound();
  const { o, customer, quoteNumber, items, requirements, hasInstall } = order;
  const stock = await stockRows(requirements.map((r) => r.materialId));
  const { prev, next } = neighborStages(o.status, hasInstall);
  const late = o.dueDate && o.dueDate < todayISO() && !["ENTREGUE", "CANCELADO"].includes(o.status);
  const machine = items.reduce((s, i) => s + Number(i.machineMinutes), 0);
  const labor = items.reduce((s, i) => s + Number(i.laborMinutes), 0);
  const [deliveries, [cfg]] = await Promise.all([
    db.select().from(schema.deliveries).where(eq(schema.deliveries.productionOrderId, o.id)).orderBy(schema.deliveries.date),
    db.select({ labor: schema.settings.laborHourCost }).from(schema.settings),
  ]);
  const move = (to: string, label: string, primary = false) => (
    <form action={moveProduction}>
      <input type="hidden" name="id" value={o.id} />
      <input type="hidden" name="to" value={to} />
      <button className={primary ? "btn-primary" : "btn-secondary"}>{label}</button>
    </form>
  );

  const [qs] = o.quoteId ? await db.select({ status: schema.quotes.status }).from(schema.quotes).where(eq(schema.quotes.id, o.quoteId)) : [];
  const quoteApproved = qs?.status === "APROVADO";
  return (
    <>
      <PageHeader
        title={`Ordem de produção ${o.number}`}
        subtitle={<><Badge label={PRODUCTION_STATUS_LABEL[o.status]} color={PRODUCTION_STATUS_COLOR[o.status]} /> <span className="ml-2">{o.title}</span></>}
        actions={<><Link href="/producao" className="btn-secondary">← Quadro</Link><Link href={`/producao/${o.id}/imprimir`} className="btn-secondary">Ficha para a oficina</Link></>}
      />

      {o.status === "CANCELADO" && quoteApproved && (
        <p className="mb-4 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
          A ordem está cancelada, mas o orçamento continua aprovado e com cobranças em aberto.{" "}
          {manager ? <Link href={`/orcamentos/${o.quoteId}/cancelar?status=CANCELADO`} className="font-medium underline">Cancelar o pedido inteiro</Link> : "Avise o gestor."}
        </p>
      )}
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {prev && o.status !== "CANCELADO" && move(prev, `← Voltar para ${PRODUCTION_STATUS_LABEL[prev]}`)}
        {next && o.status !== "CANCELADO" && move(next, `${PRODUCTION_STATUS_LABEL[next]} →`, true)}
        {o.status === "CANCELADO" && move("AGUARDANDO", "Reabrir ordem", true)}
        <span className="flex-1" />
        {!o.materialsIssued && o.status !== "CANCELADO" && (
          <form action={issueNow}><input type="hidden" name="id" value={o.id} /><button className="btn-secondary">Dar baixa nos insumos agora</button></form>
        )}
        {!["ENTREGUE", "CANCELADO"].includes(o.status) && (
          o.quoteId ? (
            <>
              <form action={cancelProduction}><input type="hidden" name="id" value={o.id} /><button className="btn-secondary" title="Cancela só a produção; o orçamento e as cobranças continuam">Cancelar só a ordem</button></form>
              {manager && <Link href={`/orcamentos/${o.quoteId}/cancelar?status=CANCELADO`} className="btn-danger">Cancelar o pedido inteiro</Link>}
            </>
          ) : (
            <form action={cancelProduction}><input type="hidden" name="id" value={o.id} /><button className="btn-danger">Cancelar ordem</button></form>
          )
        )}
      </div>

      <div className="mb-6 grid gap-4 text-sm md:grid-cols-4">
        <div className="card p-4"><div className="text-xs text-slate-500">Cliente</div>{manager ? <Link href={`/clientes/${o.customerId}`} className="font-medium text-indigo-700 hover:underline">{customer}</Link> : <span className="font-medium">{customer}</span>}</div>
        <div className="card p-4"><div className="text-xs text-slate-500">Orçamento</div>{!o.quoteId ? "—" : manager ? <Link href={`/orcamentos/${o.quoteId}`} className="text-indigo-700 hover:underline">nº {quoteNumber}</Link> : `nº ${quoteNumber}`}</div>
        <div className="card p-4"><div className="text-xs text-slate-500">Prazo de entrega</div><span className={late ? "font-semibold text-rose-700" : ""}>{dateBR(o.dueDate) || "—"}{late ? " · atrasada" : ""}</span></div>
        <div className="card p-4"><div className="text-xs text-slate-500">Tempo estimado</div>máquina {hours(machine)} · mão de obra {hours(labor)}</div>
      </div>

      {o.quoteId && <Attachments quoteId={o.quoteId} title="Projeto do cliente (anexos do orçamento)" />}

      <div className="card mb-6 overflow-x-auto">
        <h2 className="p-4 font-semibold">Itens</h2>
        <table className="table">
          <thead><tr><th className="w-10">Feito</th><th>Item</th><th>Tipo</th><th>Especificação</th><th className="text-right">Qtd</th></tr></thead>
          <tbody>
            {items.map((it) => (
              <tr key={it.id} className={it.done ? "text-slate-400" : ""}>
                <td>
                  <form action={toggleItemDone}>
                    <input type="hidden" name="itemId" value={it.id} />
                    <button aria-label={it.done ? "Marcar como não feito" : "Marcar como feito"} className={`flex h-5 w-5 items-center justify-center rounded border ${it.done ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300 bg-white"}`}>{it.done ? "✓" : ""}</button>
                  </form>
                </td>
                <td className={`font-medium ${it.done ? "line-through" : ""}`}>{it.description}</td>
                <td>{PRODUCT_TYPE_LABEL[it.type]}</td>
                <td className="text-xs">{it.specs.map((s) => <div key={s.label}><span className="text-slate-500">{s.label}:</span> {s.value}</div>)}</td>
                <td className="text-right">{number(it.quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card mb-6 overflow-x-auto">
        <h2 className="p-4 font-semibold">Insumos {o.materialsIssued ? <Badge label="baixados do estoque" color="bg-emerald-100 text-emerald-800" /> : <Badge label="reservados (baixa ao entrar em produção)" />}</h2>
        <table className="table">
          <thead><tr><th>Insumo</th><th className="text-right">Necessário</th><th className="text-right">Em estoque</th><th className="text-right">Disponível</th><th></th></tr></thead>
          <tbody>
            {requirements.map((r) => {
              const s = stock.get(r.materialId);
              const avail = s ? s.stock - s.reserved : 0;
              const short = !o.materialsIssued && avail < 0;
              return (
                <tr key={r.materialId}>
                  <td><Link href={`/estoque/${r.materialId}`} className="hover:underline">{r.name}</Link></td>
                  <td className="text-right">{number(r.quantity)} {UNIT_LABEL[r.unit]}</td>
                  <td className="text-right">{number(s?.stock ?? 0)}</td>
                  <td className={`text-right ${short ? "font-semibold text-rose-700" : ""}`}>{o.materialsIssued ? "" : number(avail)}</td>
                  <td className="text-right">{short && manager && <Link href={`/compras/novo?insumo=${r.materialId}`} className="text-xs text-indigo-700 hover:underline">comprar</Link>}</td>
                </tr>
              );
            })}
            {requirements.length === 0 && <tr><td colSpan={5} className="text-slate-500">Esta ordem não usa insumos do estoque.</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="mb-6"><TimeEntries productionOrderId={o.id} estimateMinutes={labor} estimateCost={(labor / 60) * Number(cfg?.labor ?? 0)} /></div>

      <div className="card mb-6 overflow-x-auto">
        <div className="flex items-center justify-between p-4">
          <h2 className="font-semibold">Entrega e instalação</h2>
          {!["ENTREGUE", "CANCELADO"].includes(o.status) && <Link href={`/entregas/novo?op=${o.id}`} className="btn-secondary">+ Agendar</Link>}
        </div>
        <table className="table">
          <tbody>
            {deliveries.map((d) => (
              <tr key={d.id}>
                <td><Link href={`/entregas/${d.id}`} className="text-indigo-700 hover:underline">{DELIVERY_KIND_LABEL[d.kind]}</Link></td>
                <td>{fmtDate(d.date)}{d.time ? ` às ${d.time}` : ""}</td>
                <td className="text-xs text-slate-500">{d.address}</td>
                <td className="text-right"><Badge label={DELIVERY_STATUS_LABEL[d.status]} color={DELIVERY_STATUS_COLOR[d.status]} /></td>
              </tr>
            ))}
            {deliveries.length === 0 && <tr><td colSpan={4} className="text-slate-500">Nada agendado. Ao concluir a entrega/instalação na agenda, esta ordem vai para Entregue sozinha.</td></tr>}
          </tbody>
        </table>
      </div>

      <form action={updateProduction} className="card grid gap-4 p-6 md:grid-cols-6">
        <input type="hidden" name="id" value={o.id} />
        <label className="md:col-span-2"><span className="label">Prazo de entrega</span><input type="date" name="dueDate" defaultValue={o.dueDate ?? ""} className="input" /></label>
        <label className="flex items-center gap-2 self-end pb-2 text-sm md:col-span-1"><input type="checkbox" name="priority" defaultChecked={o.priority > 0} /> Urgente</label>
        <label className="md:col-span-6"><span className="label">Observações para a oficina</span><textarea name="notes" rows={3} defaultValue={o.notes ?? ""} className="input" /></label>
        <div className="md:col-span-6"><button className="btn-primary">Salvar</button></div>
      </form>
      <p className="mt-4 text-xs text-slate-500">
        Criada em {dateBR(o.createdAt)}{o.startedAt ? ` · começou ${dateBR(o.startedAt)}` : ""}{o.finishedAt ? ` · pronta ${dateBR(o.finishedAt)}` : ""}{o.deliveredAt ? ` · entregue ${dateBR(o.deliveredAt)}` : ""}
      </p>
    </>
  );
}
