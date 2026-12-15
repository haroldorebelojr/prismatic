"use client";

import { useState } from "react";
import { useFormAction } from "@/components/use-form-action";
import { Field, FormError } from "@/components/ui";
import { PAY_CATEGORIES, PAYMENT_METHODS, RECEIVE_CATEGORIES } from "@/lib/finance";
import { createEntry } from "../actions";

type Opt = { id: number; name: string };

export function EntryForm({ type, today, customers, suppliers, employees, accounts }: { type: "RECEBER" | "PAGAR"; today: string; customers: Opt[]; suppliers: Opt[]; employees: Opt[]; accounts: Opt[] }) {
  const [state, action, pending] = useFormAction(createEntry);
  const [paidNow, setPaidNow] = useState(false);
  const [mode, setMode] = useState("PARCELAS");
  const cats = type === "RECEBER" ? RECEIVE_CATEGORIES : PAY_CATEGORIES;
  return (
    <form onSubmit={action} className="card grid gap-4 p-6 md:grid-cols-6">
      <input type="hidden" name="type" value={type} />
      <Field label="Descrição *" className="md:col-span-3"><input name="description" required className="input" placeholder={type === "PAGAR" ? "Ex.: Aluguel do galpão" : "Ex.: Serviço avulso"} /></Field>
      <Field label="Categoria *" className="md:col-span-2">
        <input name="category" list="cats" required defaultValue={cats[0]} className="input" />
        <datalist id="cats">{cats.map((c) => <option key={c} value={c} />)}</datalist>
      </Field>
      <Field label="Valor (R$) *" className="md:col-span-1"><input name="amount" inputMode="decimal" required className="input" /></Field>
      <Field label="Vencimento *" className="md:col-span-2"><input type="date" name="dueDate" defaultValue={today} required className="input" /></Field>
      <Field label="Repetir" className="md:col-span-2" hint={mode === "MENSAL" ? "Mesmo valor todo mês (aluguel, internet)" : "Divide o valor em parcelas mensais"}>
        <select name="mode" value={mode} onChange={(e) => setMode(e.target.value)} className="input">
          <option value="PARCELAS">Parcelar o valor</option>
          <option value="MENSAL">Repetir todo mês</option>
        </select>
      </Field>
      <Field label={mode === "MENSAL" ? "Quantos meses" : "Parcelas"} className="md:col-span-2"><input type="number" name="times" min={1} max={60} defaultValue={1} className="input" /></Field>
      {type === "RECEBER" ? (
        <Field label="Cliente" className="md:col-span-3">
          <select name="customerId" className="input"><option value="">—</option>{customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        </Field>
      ) : (
        <>
          <Field label="Fornecedor" className="md:col-span-3">
            <select name="supplierId" className="input"><option value="">—</option>{suppliers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          </Field>
          <Field label="Funcionário" className="md:col-span-3">
            <select name="employeeId" className="input"><option value="">—</option>{employees.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          </Field>
        </>
      )}
      <Field label="Observações" className="md:col-span-6"><input name="notes" className="input" /></Field>
      <label className="flex items-center gap-2 text-sm md:col-span-2">
        <input type="checkbox" name="paidNow" checked={paidNow} onChange={(e) => setPaidNow(e.target.checked)} /> {type === "RECEBER" ? "Já recebi (a 1ª)" : "Já paguei (a 1ª)"}
      </label>
      {paidNow && (
        <>
          <Field label="Conta" className="md:col-span-2"><select name="accountId" className="input">{accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></Field>
          <Field label="Forma" className="md:col-span-2"><select name="method" className="input">{Object.entries(PAYMENT_METHODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        </>
      )}
      <div className="flex items-center gap-3 md:col-span-6">
        <button className="btn-primary" disabled={pending}>{pending ? "Salvando..." : "Lançar"}</button>
        <FormError message={state?.error} />
      </div>
    </form>
  );
}
