import Link from "next/link";
import { and, desc, eq, gte, lt, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { LinkButton, PageHeader, StatusBadge } from "@/components/ui";
import { dateBR, money, number, UNIT_LABEL } from "@/lib/format";

export const metadata = { title: "Painel" };

export default async function Dashboard() {
  const q = schema.quotes;
  const m = schema.materials;
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const [byStatus, approvedMonth, recent, lowStock] = await Promise.all([
    db.select({ status: q.status, count: sql<number>`count(*)::int`, total: sql<string>`coalesce(sum(${q.total}),0)` }).from(q).groupBy(q.status),
    db.select({ count: sql<number>`count(*)::int`, total: sql<string>`coalesce(sum(${q.total}),0)`, cost: sql<string>`coalesce(sum(${q.totalCost}),0)` })
      .from(q).where(and(eq(q.status, "APROVADO"), gte(q.approvedAt, monthStart))),
    db.select({ id: q.id, number: q.number, title: q.title, status: q.status, total: q.total, createdAt: q.createdAt, customer: schema.customers.name })
      .from(q).innerJoin(schema.customers, eq(schema.customers.id, q.customerId)).orderBy(desc(q.number)).limit(8),
    db.select().from(m).where(and(eq(m.active, true), lt(m.stockQty, m.minStockQty))).orderBy(m.name).limit(10),
  ]);
  const stat = (s: string) => byStatus.find((b) => b.status === s);
  const open = stat("ENVIADO");
  const sent = (open?.count ?? 0) + (stat("APROVADO")?.count ?? 0) + (stat("RECUSADO")?.count ?? 0);
  const conversion = sent ? Math.round(((stat("APROVADO")?.count ?? 0) / sent) * 100) : 0;
  const am = approvedMonth[0];

  const cards = [
    { label: "Aprovado no mês", value: money(am.total), sub: `${am.count} orçamento(s) · resultado bruto ${money(Number(am.total) - Number(am.cost))}` },
    { label: "Aguardando o cliente", value: money(open?.total ?? 0), sub: `${open?.count ?? 0} orçamento(s) enviados` },
    { label: "Rascunhos", value: String(stat("RASCUNHO")?.count ?? 0), sub: "ainda não enviados" },
    { label: "Taxa de aprovação", value: `${conversion}%`, sub: "dos orçamentos enviados" },
  ];

  return (
    <>
      <PageHeader title="Painel" actions={<LinkButton href="/orcamentos/novo">Novo orçamento</LinkButton>} />
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="card p-5">
            <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{c.label}</div>
            <div className="mt-1 text-2xl font-semibold">{c.value}</div>
            <div className="mt-1 text-xs text-slate-500">{c.sub}</div>
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card overflow-x-auto lg:col-span-2">
          <div className="flex items-center justify-between p-4"><h2 className="font-semibold">Últimos orçamentos</h2><Link href="/orcamentos" className="text-sm text-indigo-700 hover:underline">Ver todos</Link></div>
          <table className="table">
            <tbody>
              {recent.map((r) => (
                <tr key={r.id}>
                  <td><Link href={`/orcamentos/${r.id}`} className="font-medium text-indigo-700 hover:underline">{r.number}</Link></td>
                  <td><div>{r.customer}</div><div className="text-xs text-slate-500">{r.title}</div></td>
                  <td className="text-slate-500">{dateBR(r.createdAt)}</td>
                  <td><StatusBadge status={r.status} /></td>
                  <td className="text-right font-medium">{money(r.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card">
          <div className="flex items-center justify-between p-4"><h2 className="font-semibold">Estoque abaixo do mínimo</h2><Link href="/insumos" className="text-sm text-indigo-700 hover:underline">Insumos</Link></div>
          <ul className="divide-y divide-slate-100 text-sm">
            {lowStock.map((i) => (
              <li key={i.id} className="flex justify-between px-4 py-2">
                <Link href={`/insumos/${i.id}`} className="hover:underline">{i.name}</Link>
                <span className="whitespace-nowrap text-rose-700">{number(i.stockQty)} / {number(i.minStockQty)} {UNIT_LABEL[i.unit]}</span>
              </li>
            ))}
            {lowStock.length === 0 && <li className="px-4 py-3 text-slate-500">Tudo certo com o estoque.</li>}
          </ul>
        </div>
      </div>
    </>
  );
}
