"use client";

import { useState } from "react";
import { useFormAction } from "@/components/use-form-action";
import { Field, FormError } from "@/components/ui";
import { hourlyCost } from "@/lib/finance";
import { money } from "@/lib/format";
import { saveEmployee } from "./actions";

type E = { id?: number; name?: string; role?: string | null; document?: string | null; phone?: string | null; hireDate?: string | null; monthlyPay?: string; chargesPercent?: string; hoursPerMonth?: string; payDay?: number; active?: boolean; notes?: string | null };
const br = (v?: string) => (v == null ? "" : String(Number(v)).replace(".", ","));
const num = (v: string) => Number(v.includes(",") ? v.replace(/\./g, "").replace(",", ".") : v) || 0;

export function EmployeeForm({ initial }: { initial: E }) {
  const [state, action, pending] = useFormAction(saveEmployee);
  const [pay, setPay] = useState(br(initial.monthlyPay ?? "0"));
  const [charges, setCharges] = useState(br(initial.chargesPercent ?? "70"));
  const [hours, setHours] = useState(br(initial.hoursPerMonth ?? "220"));
  const h = hourlyCost({ monthlyPay: num(pay), chargesPercent: num(charges), hoursPerMonth: num(hours) });
  return (
    <form onSubmit={action} className="card grid gap-4 p-6 md:grid-cols-6">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <Field label="Nome *" className="md:col-span-3"><input name="name" defaultValue={initial.name} required className="input" /></Field>
      <Field label="Função" className="md:col-span-3"><input name="role" defaultValue={initial.role ?? ""} className="input" placeholder="Ex.: Instalador, Operador de laser, Montador" /></Field>
      <Field label="CPF" className="md:col-span-2"><input name="document" defaultValue={initial.document ?? ""} className="input" /></Field>
      <Field label="Telefone" className="md:col-span-2"><input name="phone" defaultValue={initial.phone ?? ""} className="input" /></Field>
      <Field label="Admissão" className="md:col-span-2"><input type="date" name="hireDate" defaultValue={initial.hireDate ?? ""} className="input" /></Field>
      <Field label="Salário / valor mensal (R$)" className="md:col-span-2" hint="Para freelancer, use o valor médio do mês."><input name="monthlyPay" value={pay} onChange={(e) => setPay(e.target.value)} inputMode="decimal" className="input" /></Field>
      <Field label="Encargos e benefícios (%)" className="md:col-span-2" hint="CLT: ~70% (INSS, FGTS, férias, 13º, VT, VR). MEI/PJ: 0."><input name="chargesPercent" value={charges} onChange={(e) => setCharges(e.target.value)} inputMode="decimal" className="input" /></Field>
      <Field label="Horas por mês" className="md:col-span-1" hint="44 h/semana = 220"><input name="hoursPerMonth" value={hours} onChange={(e) => setHours(e.target.value)} inputMode="decimal" className="input" /></Field>
      <Field label="Dia do pagamento" className="md:col-span-1"><input type="number" name="payDay" min={1} max={28} defaultValue={initial.payDay ?? 5} className="input" /></Field>
      <div className="rounded-md bg-indigo-50 p-3 text-sm md:col-span-6">
        Custo real da hora: <b>{money(h)}</b> = {money(num(pay))} × (1 + {charges || 0}%) ÷ {hours || 0} h. Compare com a mão de obra/hora usada nos orçamentos em Configurações.
      </div>
      <Field label="Observações" className="md:col-span-5"><input name="notes" defaultValue={initial.notes ?? ""} className="input" /></Field>
      <label className="flex items-center gap-2 self-end pb-2 text-sm md:col-span-1"><input type="checkbox" name="active" defaultChecked={initial.active ?? true} /> Ativo</label>
      <div className="flex items-center gap-3 md:col-span-6">
        <button className="btn-primary" disabled={pending}>{pending ? "Salvando..." : "Salvar"}</button>
        <FormError message={state?.error} />
      </div>
    </form>
  );
}
