import { and, desc, eq, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { hourlyCost } from "@/lib/finance";
import { seesCosts } from "@/lib/permissions";
import { dateBR, money, todayISO } from "@/lib/format";
import { deleteTime } from "./actions";
import { TimeForm } from "./time-form";

export const fmtHours = (min: number) => `${(Math.round((min / 60) * 10) / 10).toLocaleString("pt-BR")} h`;

/** Horas apontadas numa OP ou numa entrega, com custo real (salário + encargos ÷ horas do mês). */
export async function TimeEntries({ productionOrderId, deliveryId, defaultActivity, defaultDate, preferIds = [], estimateMinutes, estimateCost }: {
  productionOrderId?: number | null;
  deliveryId?: number | null;
  defaultActivity?: string;
  defaultDate?: string;
  preferIds?: number[];
  estimateMinutes?: number;
  estimateCost?: number;
}) {
  const showCosts = seesCosts((await requireUser()).role);
  const t = schema.timeEntries;
  const where: SQL[] = [];
  if (deliveryId) where.push(eq(t.deliveryId, deliveryId));
  else if (productionOrderId) where.push(eq(t.productionOrderId, productionOrderId));
  const [rows, employees] = await Promise.all([
    db.select({ t, e: schema.employees }).from(t).innerJoin(schema.employees, eq(schema.employees.id, t.employeeId)).where(and(...where)).orderBy(desc(t.date), desc(t.id)),
    // só nome: salário não pode ir para o navegador
    db.select({ id: schema.employees.id, name: schema.employees.name }).from(schema.employees).where(eq(schema.employees.active, true)).orderBy(schema.employees.name),
  ]);
  const cost = (e: typeof schema.employees.$inferSelect) => hourlyCost({ monthlyPay: Number(e.monthlyPay), chargesPercent: Number(e.chargesPercent), hoursPerMonth: Number(e.hoursPerMonth) });
  const totalMin = rows.reduce((s, r) => s + r.t.minutes, 0);
  const totalCost = rows.reduce((s, r) => s + (r.t.minutes / 60) * cost(r.e), 0);
  const sorted = [...employees].sort((a, b) => Number(preferIds.includes(b.id)) - Number(preferIds.includes(a.id)));
  const over = estimateMinutes != null && estimateMinutes > 0 && totalMin > estimateMinutes;
  return (
    <div className="card overflow-x-auto">
      <div className="flex flex-wrap items-baseline justify-between gap-2 p-4">
        <h2 className="font-semibold">Horas apontadas</h2>
        <div className="text-sm">
          <b>{fmtHours(totalMin)}</b>{showCosts && <> · custo real <b>{money(totalCost)}</b></>}
          {estimateMinutes != null && (
            <span className={`ml-2 ${over ? "font-semibold text-rose-700" : "text-slate-500"}`}>
              (orçado {fmtHours(estimateMinutes)}{showCosts && estimateCost != null ? ` · ${money(estimateCost)}` : ""}{over ? " · passou do orçado" : ""})
            </span>
          )}
        </div>
      </div>
      <TimeForm employees={sorted} productionOrderId={productionOrderId} deliveryId={deliveryId} defaultActivity={defaultActivity} defaultDate={defaultDate ?? todayISO()} defaultEmployee={preferIds[0]} />
      <table className="table">
        <tbody>
          {rows.map(({ t: x, e }) => (
            <tr key={x.id}>
              <td>{dateBR(x.date)}</td><td>{e.name}</td><td>{x.activity}</td><td className="text-right">{fmtHours(x.minutes)}</td>{showCosts && <td className="text-right text-slate-500">{money((x.minutes / 60) * cost(e))}</td>}
              <td className="text-right"><form action={deleteTime}><input type="hidden" name="id" value={x.id} /><button className="text-xs text-rose-700 hover:underline">apagar</button></form></td>
            </tr>
          ))}
          {rows.length === 0 && <tr><td colSpan={6} className="text-slate-500">Nenhuma hora apontada ainda.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
