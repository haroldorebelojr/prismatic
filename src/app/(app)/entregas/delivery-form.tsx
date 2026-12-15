"use client";

import { useState } from "react";
import { useFormAction } from "@/components/use-form-action";
import { Field, FormError } from "@/components/ui";
import { DELIVERY_KIND_LABEL } from "@/lib/format";
import { saveDelivery } from "./actions";

type Customer = { id: number; name: string; address: string; phone: string | null; contactName: string | null };
type Order = { id: number; number: number; title: string | null; customerId: number };
export type DeliveryValues = {
  id?: number; kind: string; customerId?: number; productionOrderId?: number | null; date: string; time?: string | null;
  address?: string | null; contact?: string | null; vehicle?: string | null; team: number[]; notes?: string | null;
};

export function DeliveryForm({ initial, customers, orders, employees }: { initial: DeliveryValues; customers: Customer[]; orders: Order[]; employees: { id: number; name: string; role: string | null }[] }) {
  const [state, action, pending] = useFormAction(saveDelivery);
  const [customerId, setCustomerId] = useState(initial.customerId ?? 0);
  const [address, setAddress] = useState(initial.address ?? "");
  const [contact, setContact] = useState(initial.contact ?? "");
  const pick = (id: number) => {
    setCustomerId(id);
    const c = customers.find((x) => x.id === id);
    if (c) {
      if (!address) setAddress(c.address);
      if (!contact) setContact([c.contactName, c.phone].filter(Boolean).join(" · "));
    }
  };
  const ops = orders.filter((o) => !customerId || o.customerId === customerId);
  return (
    <form onSubmit={action} className="card grid gap-4 p-6 md:grid-cols-6">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <Field label="Tipo" className="md:col-span-2">
        <select name="kind" defaultValue={initial.kind} className="input">{Object.entries(DELIVERY_KIND_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      </Field>
      <Field label="Data *" className="md:col-span-2"><input type="date" name="date" defaultValue={initial.date} required className="input" /></Field>
      <Field label="Horário" className="md:col-span-2"><input type="time" name="time" defaultValue={initial.time ?? ""} className="input" /></Field>
      <Field label="Cliente *" className="md:col-span-3">
        <select name="customerId" value={customerId || ""} onChange={(e) => pick(Number(e.target.value))} className="input" required>
          <option value="">—</option>{customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Field>
      <Field label="Ordem de produção" className="md:col-span-3" hint="Ao concluir, a ordem vai para Entregue sozinha.">
        <select name="productionOrderId" defaultValue={initial.productionOrderId ?? ""} className="input">
          <option value="">— nenhuma (visita, retirada avulsa)</option>{ops.map((o) => <option key={o.id} value={o.id}>OP {o.number} · {o.title}</option>)}
        </select>
      </Field>
      <Field label="Endereço" className="md:col-span-4"><input name="address" value={address} onChange={(e) => setAddress(e.target.value)} className="input" placeholder="Rua, número, bairro, cidade" /></Field>
      <Field label="Contato no local" className="md:col-span-2"><input name="contact" value={contact} onChange={(e) => setContact(e.target.value)} className="input" /></Field>
      <Field label="Veículo" className="md:col-span-2"><input name="vehicle" defaultValue={initial.vehicle ?? ""} className="input" placeholder="Ex.: Fiorino, Saveiro, Uber" /></Field>
      <fieldset className="md:col-span-4">
        <span className="label">Equipe</span>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {employees.map((e) => (
            <label key={e.id} className="flex items-center gap-2 text-sm"><input type="checkbox" name="team" value={e.id} defaultChecked={initial.team.includes(e.id)} /> {e.name}{e.role ? <span className="text-slate-400">({e.role})</span> : null}</label>
          ))}
          {employees.length === 0 && <span className="text-sm text-slate-500">Cadastre a equipe em Equipe.</span>}
        </div>
      </fieldset>
      <Field label="Observações (o que levar, acesso, altura...)" className="md:col-span-6"><textarea name="notes" rows={3} defaultValue={initial.notes ?? ""} className="input" /></Field>
      <div className="flex items-center gap-3 md:col-span-6">
        <button className="btn-primary" disabled={pending}>{pending ? "Salvando..." : "Salvar"}</button>
        <FormError message={state?.error} />
      </div>
    </form>
  );
}
