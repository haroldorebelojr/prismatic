import Link from "next/link";
import { LinkButton, PageHeader } from "@/components/ui";
import { addDays, cashflowWeeks } from "@/lib/finance";
import { accountBalances, openEntries } from "@/lib/finance-server";
import { ACCOUNT_KIND_LABEL, dateBR, money, todayISO } from "@/lib/format";
import { FinanceTabs } from "./finance-nav";

export const metadata = { title: "Financeiro" };

export default async function FinancePage() {
  const today = todayISO();
  const [accounts, open] = await Promise.all([accountBalances(), openEntries()]);
  const balance = accounts.filter((a) => a.active).reduce((s, a) => s + a.balance, 0);
  const rows = open.map((e) => ({ ...e, open: Number(e.amount) - Number(e.paidAmount) }));
  const sum = (list: typeof rows) => list.reduce((s, e) => s + e.open, 0);
  const in30 = addDays(todayISO(), 30);
  const rec = rows.filter((e) => e.type === "RECEBER");
  const pay = rows.filter((e) => e.type === "PAGAR");
  const weeks = cashflowWeeks(balance, rows.map((e) => ({ type: e.type, dueDate: e.dueDate, open: e.open })), today, 8);
  const max = Math.max(1, ...weeks.map((w) => Math.max(w.inflow, w.outflow, Math.abs(w.balance))));
  const cards = [
    { label: "Saldo em caixa e bancos", value: money(balance), href: "/financeiro/contas", alert: balance < 0 },
    { label: "A receber em 30 dias", value: money(sum(rec.filter((e) => e.dueDate <= in30))), sub: `vencido: ${money(sum(rec.filter((e) => e.dueDate < today)))}`, href: "/financeiro/titulos?tipo=RECEBER", alert: rec.some((e) => e.dueDate < today) },
    { label: "A pagar em 30 dias", value: money(sum(pay.filter((e) => e.dueDate <= in30))), sub: `vencido: ${money(sum(pay.filter((e) => e.dueDate < today)))}`, href: "/financeiro/titulos?tipo=PAGAR", alert: pay.some((e) => e.dueDate < today) },
    { label: "Saldo previsto em 8 semanas", value: money(weeks[weeks.length - 1].balance), href: "#fluxo", alert: weeks.some((w) => w.balance < 0) },
  ];
  const next = rows.filter((e) => e.dueDate <= in30).sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 12);
  return (
    <>
      <PageHeader title="Financeiro" actions={<><Link href="/financeiro/cobranca" className="btn-secondary">✨ Cobrança com IA</Link><LinkButton href="/financeiro/novo?tipo=PAGAR">Nova despesa</LinkButton><Link href="/financeiro/novo?tipo=RECEBER" className="btn-secondary">Nova receita</Link></>} />
      <FinanceTabs active="resumo" />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <Link key={c.label} href={c.href} className={`card p-5 hover:ring-2 hover:ring-indigo-200 ${c.alert ? "border-rose-200 bg-rose-50" : ""}`}>
            <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{c.label}</div>
            <div className={`mt-1 text-2xl font-semibold ${c.alert ? "text-rose-700" : ""}`}>{c.value}</div>
            {c.sub && <div className="mt-1 text-xs text-slate-500">{c.sub}</div>}
          </Link>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-5">
        <section id="fluxo" className="card p-5 lg:col-span-3">
          <h2 className="mb-1 font-semibold">Fluxo de caixa previsto</h2>
          <p className="mb-4 text-xs text-slate-500">Saldo de hoje + o que vence em cada semana. Vencidos entram na primeira semana.</p>
          <div className="space-y-2 text-xs">
            {weeks.map((w) => (
              <div key={w.from} className="grid grid-cols-12 items-center gap-2">
                <div className="col-span-2 text-slate-500">{dateBR(w.from).slice(0, 5)}</div>
                <div className="col-span-6 space-y-0.5">
                  <div className="h-2 rounded bg-emerald-500" style={{ width: `${(w.inflow / max) * 100}%` }} title={`Entra ${money(w.inflow)}`} />
                  <div className="h-2 rounded bg-rose-400" style={{ width: `${(w.outflow / max) * 100}%` }} title={`Sai ${money(w.outflow)}`} />
                </div>
                <div className="col-span-2 text-right"><span className="text-emerald-700">+{money(w.inflow)}</span><br /><span className="text-rose-700">−{money(w.outflow)}</span></div>
                <div className={`col-span-2 text-right font-semibold ${w.balance < 0 ? "text-rose-700" : ""}`}>{money(w.balance)}</div>
              </div>
            ))}
          </div>
          <div className="mt-3 flex gap-4 text-xs text-slate-500"><span><span className="mr-1 inline-block h-2 w-3 rounded bg-emerald-500" />entra</span><span><span className="mr-1 inline-block h-2 w-3 rounded bg-rose-400" />sai</span><span>à direita: saldo no fim da semana</span></div>
        </section>
        <section className="card lg:col-span-2">
          <h2 className="p-4 font-semibold">Próximos 30 dias</h2>
          <ul className="divide-y divide-slate-100 text-sm">
            {next.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-2 px-4 py-2">
                <div className="min-w-0">
                  <Link href={`/financeiro/${e.id}`} className="block truncate hover:underline">{e.description}</Link>
                  <span className={`text-xs ${e.dueDate < today ? "font-semibold text-rose-700" : "text-slate-500"}`}>{dateBR(e.dueDate)}{e.dueDate < today ? " · vencido" : ""}</span>
                </div>
                <span className={`whitespace-nowrap font-medium ${e.type === "RECEBER" ? "text-emerald-700" : "text-rose-700"}`}>{e.type === "RECEBER" ? "+" : "−"}{money(e.open)}</span>
              </li>
            ))}
            {next.length === 0 && <li className="px-4 py-3 text-slate-500">Nada vencendo.</li>}
          </ul>
        </section>
      </div>
      <div className="mt-6 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
        {accounts.filter((a) => a.active).map((a) => (
          <div key={a.id} className="card p-4"><div className="text-xs text-slate-500">{ACCOUNT_KIND_LABEL[a.kind]}</div><div className="font-medium">{a.name}</div><div className={a.balance < 0 ? "text-rose-700" : ""}>{money(a.balance)}</div></div>
        ))}
      </div>
    </>
  );
}
