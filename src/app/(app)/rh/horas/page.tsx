import Link from "next/link";
import { and, asc, desc, eq, gte, lt, ne } from "drizzle-orm";
import { db, schema } from "@/db";
import { PageHeader } from "@/components/ui";
import { addDays, addMonths, hourlyCost } from "@/lib/finance";
import { dateBR, money, monthISO, monthLabel, todayISO } from "@/lib/format";
import { deleteTime } from "../actions";
import { fmtHours } from "../time-entries";
import { TimeForm } from "../time-form";

export const metadata = { title: "Apontamento de horas" };

export default async function HoursPage({ searchParams }: PageProps<"/rh/horas">) {
  const sp = await searchParams;
  const month = typeof sp.mes === "string" && /^\d{4}-\d{2}$/.test(sp.mes) ? sp.mes : monthISO();
  const from = `${month}-01`;
  const t = schema.timeEntries;
  const [employees, orders, rows] = await Promise.all([
    db.select({ id: schema.employees.id, name: schema.employees.name }).from(schema.employees).where(eq(schema.employees.active, true)).orderBy(asc(schema.employees.name)),
    db.select({ id: schema.productionOrders.id, number: schema.productionOrders.number, title: schema.productionOrders.title }).from(schema.productionOrders)
      .where(and(ne(schema.productionOrders.status, "CANCELADO"), gte(schema.productionOrders.createdAt, new Date(`${addDays(todayISO(), -120)}T00:00:00Z`)))).orderBy(desc(schema.productionOrders.number)),
    db.select({ t, e: schema.employees, op: schema.productionOrders.number }).from(t)
      .innerJoin(schema.employees, eq(schema.employees.id, t.employeeId))
      .leftJoin(schema.productionOrders, eq(schema.productionOrders.id, t.productionOrderId))
      .where(and(gte(t.date, from), lt(t.date, addMonths(from, 1)))).orderBy(desc(t.date), desc(t.id)),
  ]);
  const cost = (e: typeof schema.employees.$inferSelect) => hourlyCost({ monthlyPay: Number(e.monthlyPay), chargesPercent: Number(e.chargesPercent), hoursPerMonth: Number(e.hoursPerMonth) });
  const byActivity = new Map<string, number>();
  for (const r of rows) byActivity.set(r.t.activity, (byActivity.get(r.t.activity) ?? 0) + r.t.minutes);
  const nav = (m: string) => `/rh/horas?mes=${m}`;
  return (
    <>
      <PageHeader title="Apontamento de horas" subtitle="Cada hora lançada numa ordem mostra se o serviço custou o que foi orçado." actions={<Link href="/rh" className="btn-secondary">← Equipe</Link>} />
      <div className="card mb-6"><TimeForm employees={employees} orders={orders} defaultDate={todayISO()} /></div>
      <div className="mb-4 flex items-center gap-3">
        <Link href={nav(addMonths(from, -1).slice(0, 7))} className="btn-secondary">←</Link>
        <div className="min-w-40 text-center font-semibold capitalize">{monthLabel(month)}</div>
        <Link href={nav(addMonths(from, 1).slice(0, 7))} className="btn-secondary">→</Link>
        <div className="ml-4 flex flex-wrap gap-2 text-xs">{[...byActivity.entries()].sort((a, b) => b[1] - a[1]).map(([a, m]) => <span key={a} className="rounded bg-slate-100 px-2 py-1">{a}: {fmtHours(m)}</span>)}</div>
      </div>
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Data</th><th>Quem</th><th>Atividade</th><th>Onde</th><th className="text-right">Horas</th><th className="text-right">Custo</th><th></th></tr></thead>
          <tbody>
            {rows.map(({ t: x, e, op }) => (
              <tr key={x.id}>
                <td>{dateBR(x.date)}</td><td>{e.name}</td><td>{x.activity}</td>
                <td>{x.productionOrderId ? <Link href={`/producao/${x.productionOrderId}`} className="text-indigo-700 hover:underline">OP {op}</Link> : x.deliveryId ? <Link href={`/entregas/${x.deliveryId}`} className="text-indigo-700 hover:underline">serviço externo</Link> : "avulso"}</td>
                <td className="text-right">{fmtHours(x.minutes)}</td><td className="text-right text-slate-500">{money((x.minutes / 60) * cost(e))}</td>
                <td className="text-right"><form action={deleteTime}><input type="hidden" name="id" value={x.id} /><button className="text-xs text-rose-700 hover:underline">apagar</button></form></td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={7} className="text-slate-500">Nada apontado neste mês.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
