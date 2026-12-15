import Link from "next/link";
import { and, asc, desc, eq, inArray, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import { Badge, PageHeader } from "@/components/ui";
import { dateBR, DELIVERY_KIND_LABEL, DELIVERY_STATUS_COLOR, DELIVERY_STATUS_LABEL, todayISO } from "@/lib/format";
import { mapsRouteUrl, mapsSearchUrl } from "@/lib/logistics";
import { employeeNames } from "./queries";

export const metadata = { title: "Entregas e instalações" };

const weekday = (d: string) => new Intl.DateTimeFormat("pt-BR", { weekday: "long", timeZone: "UTC" }).format(new Date(`${d}T12:00:00Z`));

export default async function DeliveriesPage({ searchParams }: PageProps<"/entregas">) {
  const sp = await searchParams;
  const view = sp.ver === "concluidas" ? "concluidas" : "agenda";
  const today = todayISO();
  const d = schema.deliveries;
  const where: SQL[] = view === "agenda" ? [inArray(d.status, ["AGENDADA", "EM_ROTA"])] : [inArray(d.status, ["CONCLUIDA", "CANCELADA"])];
  const rows = await db
    .select({ d, customer: schema.customers.name, op: schema.productionOrders.number })
    .from(d)
    .innerJoin(schema.customers, eq(schema.customers.id, d.customerId))
    .leftJoin(schema.productionOrders, eq(schema.productionOrders.id, d.productionOrderId))
    .where(and(...where))
    .orderBy(...(view === "agenda" ? [asc(d.date), asc(d.time)] : [desc(d.date)]))
    .limit(view === "agenda" ? 500 : 100);
  const names = await employeeNames([...new Set(rows.flatMap((r) => r.d.team))]);
  const [s] = await db.select({ origin: schema.settings.companyAddress }).from(schema.settings);
  // OPs prontas sem agendamento: lembrete
  const ready = await db
    .select({ id: schema.productionOrders.id, number: schema.productionOrders.number, title: schema.productionOrders.title, customer: schema.customers.name })
    .from(schema.productionOrders)
    .innerJoin(schema.customers, eq(schema.customers.id, schema.productionOrders.customerId))
    .where(inArray(schema.productionOrders.status, ["PRONTO", "INSTALACAO"]));
  const scheduled = new Set(rows.map((r) => r.d.productionOrderId));
  const unscheduled = view === "agenda" ? ready.filter((r) => !scheduled.has(r.id)) : [];
  const days = new Map<string, typeof rows>();
  for (const r of rows) {
    const key = view === "agenda" && r.d.date < today ? "atrasadas" : r.d.date;
    days.set(key, [...(days.get(key) ?? []), r]);
  }
  return (
    <>
      <PageHeader
        title="Entregas e instalações"
        subtitle="Agenda da equipe externa. Ao concluir, a ordem de produção vai para Entregue e o saldo do cliente fica marcado para cobrar."
        actions={<Link href="/entregas/novo" className="btn-primary">+ Agendar</Link>}
      />
      <div className="mb-4 flex gap-2 text-sm">
        <Link href="/entregas" className={view === "agenda" ? "btn-primary" : "btn-secondary"}>Agenda</Link>
        <Link href="/entregas?ver=concluidas" className={view === "concluidas" ? "btn-primary" : "btn-secondary"}>Concluídas</Link>
      </div>
      {unscheduled.length > 0 && (
        <div className="card mb-6 border-amber-200 bg-amber-50 p-4 text-sm">
          <div className="mb-2 font-semibold text-amber-900">Prontas e sem data marcada</div>
          <ul className="space-y-1">
            {unscheduled.map((o) => (
              <li key={o.id}>OP {o.number} · {o.title} · {o.customer} <Link href={`/entregas/novo?op=${o.id}`} className="ml-2 text-indigo-700 hover:underline">agendar</Link></li>
            ))}
          </ul>
        </div>
      )}
      {[...days.entries()].map(([day, list]) => {
        const route = mapsRouteUrl(s?.origin, list.filter((r) => r.d.status !== "CANCELADA").map((r) => r.d.address ?? ""));
        return (
          <div key={day} className="card mb-4">
            <div className="flex items-center justify-between border-b border-slate-100 p-4">
              <h2 className={`font-semibold ${day === "atrasadas" ? "text-rose-700" : ""}`}>
                {day === "atrasadas" ? "Atrasadas (data já passou)" : <>{dateBR(day)} <span className="font-normal capitalize text-slate-500">{day === today ? "hoje" : weekday(day)}</span></>}
              </h2>
              {view === "agenda" && day !== "atrasadas" && route && list.length > 1 && <a href={route} target="_blank" rel="noreferrer" className="text-sm text-indigo-700 hover:underline">Rota do dia no Maps ↗</a>}
            </div>
            <table className="table">
              <tbody>
                {list.map(({ d: x, customer, op }) => (
                  <tr key={x.id}>
                    <td className="w-16 font-medium">{x.time ?? "—"}</td>
                    <td><Link href={`/entregas/${x.id}`} className="font-medium text-indigo-700 hover:underline">{DELIVERY_KIND_LABEL[x.kind]} · {customer}</Link>{op ? <span className="ml-2 text-xs text-slate-500">OP {op}</span> : null}
                      {x.address && <div className="text-xs text-slate-500"><a href={mapsSearchUrl(x.address)} target="_blank" rel="noreferrer" className="hover:underline">{x.address}</a></div>}
                    </td>
                    <td className="text-xs text-slate-600">{x.team.map((t) => names.get(t)).filter(Boolean).join(", ")}{x.vehicle ? ` · ${x.vehicle}` : ""}</td>
                    <td className="text-right">{view === "concluidas" && <span className="mr-2 text-xs text-slate-500">{dateBR(x.date)}</span>}<Badge label={DELIVERY_STATUS_LABEL[x.status]} color={DELIVERY_STATUS_COLOR[x.status]} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
      {rows.length === 0 && <div className="card p-6 text-sm text-slate-500">{view === "agenda" ? "Nada agendado." : "Nenhuma concluída ainda."}</div>}
    </>
  );
}
