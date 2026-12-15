import Link from "next/link";
import { asc, desc } from "drizzle-orm";
import { db, schema } from "@/db";
import { Badge, PageHeader } from "@/components/ui";
import { hourlyCost, weightedHourlyCost } from "@/lib/finance";
import { money, monthISO, monthLabel } from "@/lib/format";
import { generatePayroll } from "./actions";
import { minutesByEmployee } from "./queries";
import { fmtHours } from "./time-entries";

export const metadata = { title: "Equipe" };

export default async function TeamPage() {
  const month = monthISO();
  const [list, mins, [s]] = await Promise.all([
    db.select().from(schema.employees).orderBy(desc(schema.employees.active), asc(schema.employees.name)),
    minutesByEmployee(month),
    db.select({ labor: schema.settings.laborHourCost }).from(schema.settings),
  ]);
  const rows = list.map((e) => ({
    e,
    hourly: hourlyCost({ monthlyPay: Number(e.monthlyPay), chargesPercent: Number(e.chargesPercent), hoursPerMonth: Number(e.hoursPerMonth) }),
    m: mins.get(e.id),
  }));
  const active = rows.filter((r) => r.e.active);
  const payroll = active.reduce((sum, r) => sum + Number(r.e.monthlyPay) * (1 + Number(r.e.chargesPercent) / 100), 0);
  const realHour = weightedHourlyCost(active.map((r) => ({ cost: r.hourly, minutes: r.m?.total || Number(r.e.hoursPerMonth) * 60 })));
  const quoted = Number(s?.labor ?? 0);
  const totalMin = active.reduce((sum, r) => sum + (r.m?.total ?? 0), 0);
  const onOrders = active.reduce((sum, r) => sum + (r.m?.onOrders ?? 0), 0);
  return (
    <>
      <PageHeader
        title="Equipe"
        subtitle="Quem trabalha, quanto custa a hora de verdade e onde as horas foram gastas."
        actions={<><Link href="/rh/horas" className="btn-secondary">Apontamento de horas</Link><Link href="/rh/novo" className="btn-primary">+ Funcionário</Link></>}
      />
      <div className="mb-6 grid gap-4 md:grid-cols-4">
        <div className="card p-5"><div className="text-xs uppercase text-slate-500">Folha com encargos</div><div className="text-2xl font-semibold">{money(payroll)}</div><div className="text-xs text-slate-500">{active.length} ativo(s) por mês</div></div>
        <div className={`card p-5 ${quoted && realHour > quoted ? "border-rose-200 bg-rose-50" : ""}`}>
          <div className="text-xs uppercase text-slate-500">Hora real × hora orçada</div>
          <div className="text-2xl font-semibold">{money(realHour)} <span className="text-base font-normal text-slate-500">× {money(quoted)}</span></div>
          <div className="text-xs text-slate-500">{quoted && realHour > quoted ? "Os orçamentos estão cobrando a hora abaixo do custo. Ajuste em Configurações." : "Hora orçada vem de Configurações."}</div>
        </div>
        <div className="card p-5"><div className="text-xs uppercase text-slate-500">Horas em {monthLabel(month)}</div><div className="text-2xl font-semibold">{fmtHours(totalMin)}</div><div className="text-xs text-slate-500">{totalMin ? Math.round((onOrders / totalMin) * 100) : 0}% em ordens e serviços externos</div></div>
        <div className="card flex flex-col justify-between p-5">
          <div className="text-xs uppercase text-slate-500">Folha do mês</div>
          <form action={generatePayroll}><input type="hidden" name="month" value={month} /><button className="btn-secondary mt-2 w-full">Lançar folha de {monthLabel(month)} em Contas a pagar</button></form>
        </div>
      </div>
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Nome</th><th>Função</th><th className="text-right">Salário</th><th className="text-right">Encargos</th><th className="text-right">Custo/hora</th><th className="text-right">Horas no mês</th><th></th></tr></thead>
          <tbody>
            {rows.map(({ e, hourly, m }) => (
              <tr key={e.id} className={e.active ? "" : "text-slate-400"}>
                <td><Link href={`/rh/${e.id}`} className="font-medium text-indigo-700 hover:underline">{e.name}</Link></td>
                <td>{e.role}</td>
                <td className="text-right">{money(e.monthlyPay)}</td>
                <td className="text-right">{Number(e.chargesPercent).toLocaleString("pt-BR")}%</td>
                <td className="text-right font-medium">{money(hourly)}</td>
                <td className="text-right">{fmtHours(m?.total ?? 0)}</td>
                <td className="text-right">{!e.active && <Badge label="inativo" />}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={7} className="text-slate-500">Cadastre a equipe para apontar horas e lançar a folha.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
