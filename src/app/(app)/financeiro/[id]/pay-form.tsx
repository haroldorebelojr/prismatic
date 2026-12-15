"use client";

import { useFormAction } from "@/components/use-form-action";
import { Field, FormError } from "@/components/ui";
import { PAYMENT_METHODS } from "@/lib/finance";
import { payEntry } from "../actions";

export function PayForm({ id, open, today, accounts, receive }: { id: number; open: number; today: string; accounts: { id: number; name: string }[]; receive: boolean }) {
  const [state, action, pending] = useFormAction(payEntry);
  return (
    <form onSubmit={action} className="card grid gap-4 p-6 md:grid-cols-12">
      <input type="hidden" name="id" value={id} />
      <h2 className="font-semibold md:col-span-12">{receive ? "Registrar recebimento" : "Registrar pagamento"}</h2>
      <Field label="Valor (R$)" className="md:col-span-2" hint="Pode ser parte do valor"><input name="amount" inputMode="decimal" defaultValue={open.toFixed(2).replace(".", ",")} className="input" /></Field>
      <Field label="Data" className="md:col-span-3"><input type="date" name="date" defaultValue={today} className="input" /></Field>
      <Field label="Conta" className="md:col-span-3"><select name="accountId" className="input">{accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></Field>
      <Field label="Forma" className="md:col-span-2"><select name="method" className="input">{Object.entries(PAYMENT_METHODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
      <div className="flex items-end md:col-span-2"><button className="btn-primary w-full" disabled={pending}>{pending ? "..." : receive ? "Recebi" : "Paguei"}</button></div>
      <div className="md:col-span-12"><FormError message={state?.error} />{state?.ok && <span className="text-sm text-emerald-700">Lançado.</span>}</div>
    </form>
  );
}
