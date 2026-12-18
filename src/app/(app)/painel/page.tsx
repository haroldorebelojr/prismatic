import Link from "next/link";
import { and, desc, eq, gte, lt, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { LinkButton, PageHeader, StatusBadge } from "@/components/ui";
import { dateBR, money, number, todayISO, UNIT_LABEL } from "@/lib/format";
import { inArray, notInArray } from "drizzle-orm";
import { accountBalances } from "@/lib/finance-server";
import { DailySummary } from "@/components/daily-summary";

export const metadata = { title: "Painel" };

export default async function Dashboard() {
  const q = schema.quotes;
  const m = schema.materials;
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const po = schema.productionOrders;
  const pu = schema.purchaseOrders;
  const today = todayISO();
  const [production, purchases] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)::int`, late: sql<number>`count(*) filter (where ${po.dueDate} < ${today})::int`, ready: sql<number>`count(*) filter (where ${po.status} = 'PRONTO')::int` })
      .from(po)
      .where(notInArray(po.status, ["ENTREGUE", "CANCELADO"])),
    db
      .select({ count: sql<number>`count(*)::int`, total: sql<string>`coalesce(sum(${pu.total}),0)`, late: sql<number>`count(*) filter (where ${pu.expectedDate} < ${today})::int` })
      .from(pu)
      .where(inArray(pu.status, ["ENVIADO", "PARCIAL"])),
  ]);
  const [byStatus, approvedMonth, recent, lowStock] = await Promise.all([
    db.select({ status: q.status, count: sql<number>`count(*)::int`, total: sql<string>`coalesce(sum(${q.total}),0)` }).from(q).groupBy(q.status),
    db.select({ count: sql<number>`count(*)::int`, total: sql<string>`coalesce(sum(${q.total}),0)`, cost: sql<string>`coalesce(sum(${q.totalCost}),0)` })
      .from(q).where(and(eq(q.status, "APROVADO"), gte(q.approvedAt, monthStart))),
    db.select({ id: q.id, number: q.number, title: q.title, status: q.status, total: q.total, createdAt: q.createdAt, customer: schema.customers.name })
      .from(q).innerJoin(schema.customers, eq(schema.customers.id, q.customerId)).orderBy(desc(q.number)).limit(8),
    db.select().from(m).where(and(eq(m.active, true), lt(m.stockQty, m.minStockQty))).orderBy(m.name).limit(50),
  ]);
  const fe = schema.financialEntries;
  const in7 = new Date(`${today}T12:00:00Z`);
  in7.setUTCDate(in7.getUTCDate() + 7);
  const week = in7.toISOString().slice(0, 10);
  const [[fin], [agenda], balances] = await Promise.all([
    db
      .select({
        lateIn: sql<string>`coalesce(sum(${fe.amount} - ${fe.paidAmount}) filter (where ${fe.type} = 'RECEBER' and ${fe.dueDate} < ${today}), 0)`,
        lateInN: sql<number>`count(*) filter (where ${fe.type} = 'RECEBER' and ${fe.dueDate} < ${today})::int`,
        payWeek: sql<string>`coalesce(sum(${fe.amount} - ${fe.paidAmount}) filter (where ${fe.type} = 'PAGAR' and ${fe.dueDate} <= ${week}), 0)`,
        payWeekN: sql<number>`count(*) filter (where ${fe.type} = 'PAGAR' and ${fe.dueDate} <= ${week})::int`,
      })
      .from(fe)
      .where(inArray(fe.status, ["ABERTO", "PARCIAL"])),
    db
      .select({ today: sql<number>`count(*) filter (where ${schema.deliveries.date} = ${today})::int`, late: sql<number>`count(*) filter (where ${schema.deliveries.date} < ${today})::int` })
      .from(schema.deliveries)
      .where(inArray(schema.deliveries.status, ["AGENDADA", "EM_ROTA"])),
    accountBalances(),
  ]);
  const cash = balances.filter((b) => b.active).reduce((sum, b) => sum + b.balance, 0);
  const money3 = [
    { label: "Saldo em caixa e bancos", value: money(cash), sub: "soma das contas ativas", href: "/financeiro/contas", alert: cash < 0 },
    { label: "Recebimentos vencidos", value: money(fin.lateIn), sub: `${fin.lateInN} título(s) para cobrar`, href: "/financeiro/titulos?tipo=RECEBER&ver=vencidos", alert: fin.lateInN > 0 },
    { label: "A pagar em 7 dias", value: money(fin.payWeek), sub: `${fin.payWeekN} conta(s), incluindo vencidas`, href: "/financeiro/titulos?tipo=PAGAR" },
    { label: "Entregas e instalações hoje", value: String(agenda.today), sub: agenda.late ? `${agenda.late} atrasada(s) na agenda` : "veja a agenda", href: "/entregas", alert: agenda.late > 0 },
  ];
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

  const ops = [
    { label: "Em produção", value: String(production[0].count), sub: `${production[0].ready} pronta(s) para entregar`, href: "/producao" },
    { label: "Ordens atrasadas", value: String(production[0].late), sub: "prazo de entrega vencido", href: "/producao", alert: production[0].late > 0 },
    { label: "Compras a receber", value: money(purchases[0].total), sub: `${purchases[0].count} pedido(s)${purchases[0].late ? ` · ${purchases[0].late} atrasado(s)` : ""}`, href: "/compras?status=ENVIADO" },
    { label: "Estoque abaixo do mínimo", value: String(lowStock.length), sub: "veja a sugestão de compra", href: "/compras/sugestao", alert: lowStock.length > 0 },
  ];

  const [{ newLeads }] = await db.select({ newLeads: sql<number>`count(*)::int` }).from(schema.siteLeads).where(eq(schema.siteLeads.status, "NOVO"));
  return (
    <>
      <PageHeader title="Painel" actions={<LinkButton href="/orcamentos/novo">Novo orçamento</LinkButton>} />
      {newLeads > 0 && (
        <Link href="/site?status=NOVO" className="mb-4 flex items-center justify-between rounded-lg border border-fuchsia-200 bg-fuchsia-50 px-4 py-3 text-sm text-fuchsia-900 hover:bg-fuchsia-100">
          <span><strong>{newLeads}</strong> {newLeads === 1 ? "pedido novo chegou" : "pedidos novos chegaram"} pelo site.</span>
          <span className="font-medium">Ver pedidos →</span>
        </Link>
      )}
      <DailySummary />
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="card p-5">
            <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{c.label}</div>
            <div className="mt-1 text-2xl font-semibold">{c.value}</div>
            <div className="mt-1 text-xs text-slate-500">{c.sub}</div>
          </div>
        ))}
      </div>
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {ops.map((c) => (
          <Link key={c.label} href={c.href} className={`card p-5 hover:ring-2 hover:ring-indigo-200 ${c.alert ? "border-rose-200 bg-rose-50" : ""}`}>
            <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{c.label}</div>
            <div className={`mt-1 text-2xl font-semibold ${c.alert ? "text-rose-700" : ""}`}>{c.value}</div>
            <div className="mt-1 text-xs text-slate-500">{c.sub}</div>
          </Link>
        ))}
      </div>
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {money3.map((c) => (
          <Link key={c.label} href={c.href} className={`card p-5 hover:ring-2 hover:ring-indigo-200 ${c.alert ? "border-rose-200 bg-rose-50" : ""}`}>
            <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{c.label}</div>
            <div className={`mt-1 text-2xl font-semibold ${c.alert ? "text-rose-700" : ""}`}>{c.value}</div>
            <div className="mt-1 text-xs text-slate-500">{c.sub}</div>
          </Link>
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
          <div className="flex items-center justify-between p-4"><h2 className="font-semibold">Estoque abaixo do mínimo</h2><Link href="/estoque" className="text-sm text-indigo-700 hover:underline">Estoque</Link></div>
          <ul className="divide-y divide-slate-100 text-sm">
            {lowStock.slice(0, 10).map((i) => (
              <li key={i.id} className="flex justify-between px-4 py-2">
                <Link href={`/estoque/${i.id}`} className="hover:underline">{i.name}</Link>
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
