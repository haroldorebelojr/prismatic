import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { Badge, PageHeader } from "@/components/ui";
import { dateBR, DELIVERY_KIND_LABEL, DELIVERY_STATUS_COLOR, DELIVERY_STATUS_LABEL } from "@/lib/format";
import { mapsSearchUrl, whatsappUrl } from "@/lib/logistics";
import { setDeliveryStatus, startRoute } from "../actions";
import { DeliveryForm } from "../delivery-form";
import { formOptions } from "../queries";
import { CompleteForm } from "./complete-form";
import { TimeEntries } from "../../rh/time-entries";

export default async function DeliveryPage({ params }: PageProps<"/entregas/[id]">) {
  const { id } = await params;
  const [row] = await db
    .select({ d: schema.deliveries, c: schema.customers, op: schema.productionOrders })
    .from(schema.deliveries)
    .innerJoin(schema.customers, eq(schema.customers.id, schema.deliveries.customerId))
    .leftJoin(schema.productionOrders, eq(schema.productionOrders.id, schema.deliveries.productionOrderId))
    .where(eq(schema.deliveries.id, Number(id)));
  if (!row) notFound();
  const { d, c, op } = row;
  const opts = await formOptions();
  if (op && !opts.orders.some((o) => o.id === op.id)) opts.orders.push({ id: op.id, number: op.number, title: op.title, customerId: op.customerId });
  const team = opts.employees.filter((e) => d.team.includes(e.id));
  const open = d.status === "AGENDADA" || d.status === "EM_ROTA";
  const kind = DELIVERY_KIND_LABEL[d.kind].toLowerCase();
  const wa = whatsappUrl(c.phone, `Olá ${c.contactName ?? c.name}! Confirmando a ${kind} no dia ${dateBR(d.date)}${d.time ? ` às ${d.time}` : ""}${d.address ? ` em ${d.address}` : ""}.`);
  return (
    <>
      <PageHeader
        title={`${DELIVERY_KIND_LABEL[d.kind]} · ${c.name}`}
        subtitle={<><Badge label={DELIVERY_STATUS_LABEL[d.status]} color={DELIVERY_STATUS_COLOR[d.status]} /> <span className="ml-2">{dateBR(d.date)}{d.time ? ` às ${d.time}` : ""}</span></>}
        actions={<><Link href="/entregas" className="btn-secondary">← Agenda</Link><Link href={`/entregas/${d.id}/imprimir`} className="btn-secondary">Comprovante para assinar</Link></>}
      />
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {d.status === "AGENDADA" && <form action={startRoute}><input type="hidden" name="id" value={d.id} /><button className="btn-primary">Saiu para o cliente →</button></form>}
        {d.address && <a href={mapsSearchUrl(d.address)} target="_blank" rel="noreferrer" className="btn-secondary">Abrir no Maps ↗</a>}
        {wa && <a href={wa} target="_blank" rel="noreferrer" className="btn-secondary">Avisar no WhatsApp ↗</a>}
        <span className="flex-1" />
        {open && <form action={setDeliveryStatus}><input type="hidden" name="id" value={d.id} /><input type="hidden" name="to" value="CANCELADA" /><button className="btn-danger">Cancelar</button></form>}
        {d.status === "CANCELADA" && <form action={setDeliveryStatus}><input type="hidden" name="id" value={d.id} /><input type="hidden" name="to" value="AGENDADA" /><button className="btn-secondary">Reabrir</button></form>}
      </div>
      <div className="mb-6 grid gap-4 text-sm md:grid-cols-4">
        <div className="card p-4"><div className="text-xs text-slate-500">Endereço</div>{d.address ?? "—"}</div>
        <div className="card p-4"><div className="text-xs text-slate-500">Contato</div>{d.contact ?? "—"}</div>
        <div className="card p-4"><div className="text-xs text-slate-500">Equipe e veículo</div>{team.map((t) => t.name).join(", ") || "—"}{d.vehicle ? ` · ${d.vehicle}` : ""}</div>
        <div className="card p-4"><div className="text-xs text-slate-500">Ordem de produção</div>{op ? <Link href={`/producao/${op.id}`} className="text-indigo-700 hover:underline">OP {op.number} · {op.title}</Link> : "—"}</div>
      </div>
      {d.status === "CONCLUIDA" && (
        <div className="card mb-6 border-emerald-200 bg-emerald-50 p-4 text-sm">Concluída em {dateBR(d.completedAt)} · recebido por <b>{d.receivedBy}</b>{d.notes ? ` · ${d.notes}` : ""}</div>
      )}
      {open && <div className="mb-6"><CompleteForm id={d.id} contact={d.contact?.split(" · ")[0] ?? ""} /></div>}
      <div className="mb-6"><TimeEntries deliveryId={d.id} productionOrderId={op?.id ?? null} defaultActivity={d.kind === "INSTALACAO" ? "Instalação" : "Entrega"} defaultDate={d.date} preferIds={d.team} /></div>
      {open && (
        <>
          <h2 className="mb-2 font-semibold">Editar agendamento</h2>
          <DeliveryForm initial={{ ...d }} {...opts} />
        </>
      )}
    </>
  );
}
