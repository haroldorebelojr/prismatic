import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq, gte } from "drizzle-orm";
import { db, schema } from "@/db";
import { PageHeader } from "@/components/ui";
import { addMonths, hourlyCost } from "@/lib/finance";
import { dateBR, money, monthISO } from "@/lib/format";
import { deleteTime } from "../actions";
import { EmployeeForm } from "../employee-form";
import { fmtHours } from "../time-entries";

export default async function EmployeePage({ params }: PageProps<"/rh/[id]">) {
  const { id } = await params;
  const [e] = await db.select().from(schema.employees).where(eq(schema.employees.id, Number(id)));
  if (!e) notFound();
  const t = schema.timeEntries;
  const since = addMonths(`${monthISO()}-01`, -2);
  const entries = await db
    .select({ t, op: schema.productionOrders.number, opId: schema.productionOrders.id })
    .from(t)
    .leftJoin(schema.productionOrders, eq(schema.productionOrders.id, t.productionOrderId))
    .where(and(eq(t.employeeId, e.id), gte(t.date, since)))
    .orderBy(desc(t.date), desc(t.id));
  const h = hourlyCost({ monthlyPay: Number(e.monthlyPay), chargesPercent: Number(e.chargesPercent), hoursPerMonth: Number(e.hoursPerMonth) });
  return (
    <>
      <PageHeader title={e.name} subtitle={`${e.role ?? "Sem função"} · custo da hora ${money(h)}`} actions={<Link href="/rh" className="btn-secondary">← Equipe</Link>} />
      <div className="mb-6"><EmployeeForm initial={e} /></div>
      <div className="card overflow-x-auto">
        <h2 className="p-4 font-semibold">Horas dos últimos 3 meses</h2>
        <table className="table">
          <tbody>
            {entries.map(({ t: x, op, opId }) => (
              <tr key={x.id}>
                <td>{dateBR(x.date)}</td><td>{x.activity}</td>
                <td>{opId ? <Link href={`/producao/${opId}`} className="text-indigo-700 hover:underline">OP {op}</Link> : x.deliveryId ? <Link href={`/entregas/${x.deliveryId}`} className="text-indigo-700 hover:underline">serviço externo</Link> : "avulso"}</td>
                <td className="text-right">{fmtHours(x.minutes)}</td><td className="text-right text-slate-500">{money((x.minutes / 60) * h)}</td>
                <td className="text-right"><form action={deleteTime}><input type="hidden" name="id" value={x.id} /><button className="text-xs text-rose-700 hover:underline">apagar</button></form></td>
              </tr>
            ))}
            {entries.length === 0 && <tr><td colSpan={6} className="text-slate-500">Nenhuma hora apontada.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
