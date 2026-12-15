import { PageHeader } from "@/components/ui";
import { accountBalances } from "@/lib/finance-server";
import { ACCOUNT_KIND_LABEL, money } from "@/lib/format";
import { saveAccount } from "../actions";
import { FinanceTabs } from "../finance-nav";

export const metadata = { title: "Contas e caixa" };

function AccountRow({ a }: { a?: { id: number; name: string; kind: string; openingBalance: string; active: boolean; balance: number } }) {
  return (
    <form action={saveAccount} className="grid items-end gap-2 border-b border-slate-100 px-4 py-3 md:grid-cols-12">
      {a && <input type="hidden" name="id" value={a.id} />}
      <label className="md:col-span-4"><span className="label">Nome</span><input name="name" defaultValue={a?.name} placeholder="Ex.: Banco do Brasil" className="input" /></label>
      <label className="md:col-span-2"><span className="label">Tipo</span>
        <select name="kind" defaultValue={a?.kind ?? "BANCO"} className="input">{Object.entries(ACCOUNT_KIND_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      </label>
      <label className="md:col-span-2"><span className="label">Saldo inicial</span><input name="openingBalance" inputMode="decimal" defaultValue={a ? String(Number(a.openingBalance)).replace(".", ",") : "0"} className="input" /></label>
      <label className="flex items-center gap-2 pb-2 text-sm md:col-span-1"><input type="checkbox" name="active" defaultChecked={a?.active ?? true} /> Ativa</label>
      <div className="pb-2 text-right font-semibold md:col-span-2">{a ? money(a.balance) : ""}</div>
      <button className="btn-secondary md:col-span-1">{a ? "Salvar" : "Criar"}</button>
    </form>
  );
}

export default async function AccountsPage() {
  const accounts = await accountBalances();
  return (
    <>
      <PageHeader title="Contas e caixa" subtitle="Saldo inicial = quanto havia na conta no dia em que começou a usar o sistema. O saldo atual soma os recebimentos e tira os pagamentos." />
      <FinanceTabs active="contas" />
      <div className="card">
        {accounts.map((a) => <AccountRow key={a.id} a={a} />)}
        <div className="px-4 pt-3 text-xs font-semibold uppercase text-slate-500">Nova conta</div>
        <AccountRow />
      </div>
    </>
  );
}
