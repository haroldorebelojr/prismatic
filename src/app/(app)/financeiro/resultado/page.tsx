import Link from "next/link";
import { and, eq, gte, lt, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { PageHeader } from "@/components/ui";
import { addMonths } from "@/lib/finance";
import { money, monthISO, monthLabel } from "@/lib/format";
import { FinanceTabs } from "../finance-nav";

export const metadata = { title: "Resultado do mês" };

export default async function ResultPage({ searchParams }: PageProps<"/financeiro/resultado">) {
  const sp = await searchParams;
  const month = typeof sp.mes === "string" && /^\d{4}-\d{2}$/.test(sp.mes) ? sp.mes : monthISO();
  const from = `${month}-01`;
  const to = addMonths(from, 1);
  const fe = schema.financialEntries;
  const fp = schema.financialPayments;
  const cash = await db
    .select({ type: fe.type, category: fe.category, total: sql<string>`sum(${fp.amount})` })
    .from(fp)
    .innerJoin(fe, eq(fe.id, fp.entryId))
    .where(and(gte(fp.date, from), lt(fp.date, to)))
    .groupBy(fe.type, fe.category);
  const [sold] = await db
    .select({ total: sql<string>`coalesce(sum(${schema.quotes.total}),0)`, cost: sql<string>`coalesce(sum(${schema.quotes.totalCost}),0)`, n: sql<number>`count(*)::int` })
    .from(schema.quotes)
    .where(and(eq(schema.quotes.status, "APROVADO"), gte(schema.quotes.approvedAt, new Date(`${from}T03:00:00Z`)), lt(schema.quotes.approvedAt, new Date(`${to}T03:00:00Z`))));
  const inc = cash.filter((c) => c.type === "RECEBER").sort((a, b) => Number(b.total) - Number(a.total));
  const out = cash.filter((c) => c.type === "PAGAR").sort((a, b) => Number(b.total) - Number(a.total));
  const ti = inc.reduce((s, c) => s + Number(c.total), 0);
  const to_ = out.reduce((s, c) => s + Number(c.total), 0);
  const result = ti - to_;
  const nav = (m: string) => `/financeiro/resultado?mes=${m}`;
  return (
    <>
      <PageHeader title="Resultado do mês" subtitle="Pelo caixa: o que entrou e saiu de verdade no mês." />
      <FinanceTabs active="resultado" />
      <div className="mb-4 flex items-center gap-3">
        <Link href={nav(addMonths(from, -1).slice(0, 7))} className="btn-secondary">←</Link>
        <div className="min-w-40 text-center font-semibold capitalize">{monthLabel(month)}</div>
        <Link href={nav(addMonths(from, 1).slice(0, 7))} className="btn-secondary">→</Link>
      </div>
      <div className="mb-6 grid gap-4 md:grid-cols-4">
        <div className="card p-5"><div className="text-xs uppercase text-slate-500">Entrou</div><div className="text-2xl font-semibold text-emerald-700">{money(ti)}</div></div>
        <div className="card p-5"><div className="text-xs uppercase text-slate-500">Saiu</div><div className="text-2xl font-semibold text-rose-700">{money(to_)}</div></div>
        <div className={`card p-5 ${result < 0 ? "border-rose-200 bg-rose-50" : ""}`}><div className="text-xs uppercase text-slate-500">Resultado</div><div className={`text-2xl font-semibold ${result < 0 ? "text-rose-700" : ""}`}>{money(result)}</div></div>
        <div className="card p-5"><div className="text-xs uppercase text-slate-500">Vendido no mês</div><div className="text-2xl font-semibold">{money(sold.total)}</div><div className="text-xs text-slate-500">{sold.n} orçamento(s) aprovados · custo estimado {money(sold.cost)}</div></div>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        {[["Entradas por categoria", inc, "text-emerald-700"], ["Saídas por categoria", out, "text-rose-700"]].map(([title, list, color]) => (
          <div key={title as string} className="card">
            <h2 className="p-4 font-semibold">{title as string}</h2>
            <table className="table">
              <tbody>
                {(list as typeof inc).map((c) => <tr key={c.category}><td>{c.category}</td><td className={`text-right font-medium ${color}`}>{money(c.total)}</td></tr>)}
                {(list as typeof inc).length === 0 && <tr><td className="text-slate-500">Nada no mês.</td></tr>}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </>
  );
}
