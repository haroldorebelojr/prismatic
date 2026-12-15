"use client";

import { useFormAction } from "@/components/use-form-action";
import { Field, FormError } from "@/components/ui";
import { savePartner } from "./actions";

type Partner = {
  id?: number; name?: string; kind?: string | null; document?: string | null; phone?: string | null; email?: string | null;
  pixKey?: string | null; commissionPercent?: string; notes?: string | null; active?: boolean;
};

export const PARTNER_KINDS = ["Cerimonialista", "Arquiteto(a)", "Decorador(a)", "Designer", "Agência", "Buffet / espaço de eventos", "Cliente indicador", "Outro"];

export function PartnerForm({ partner = {} }: { partner?: Partner }) {
  const [state, action, pending] = useFormAction(savePartner);
  const v = (x?: string | null) => x ?? "";
  return (
    <form onSubmit={action} className="card grid gap-4 p-6 md:grid-cols-6">
      {partner.id && <input type="hidden" name="id" value={partner.id} />}
      <Field label="Nome *" className="md:col-span-3"><input name="name" required defaultValue={v(partner.name)} className="input" /></Field>
      <Field label="Tipo" className="md:col-span-2">
        <input name="kind" list="partner-kinds" defaultValue={v(partner.kind)} className="input" placeholder="Cerimonialista" />
        <datalist id="partner-kinds">{PARTNER_KINDS.map((k) => <option key={k} value={k} />)}</datalist>
      </Field>
      <Field label="Comissão (%)" className="md:col-span-1" hint="Sobre o valor pago pelo cliente">
        <input name="commissionPercent" type="number" step="0.5" min={0} max={50} defaultValue={partner.commissionPercent ?? "10"} className="input" />
      </Field>
      <Field label="CPF / CNPJ" className="md:col-span-2"><input name="document" defaultValue={v(partner.document)} className="input" /></Field>
      <Field label="Telefone / WhatsApp" className="md:col-span-2"><input name="phone" defaultValue={v(partner.phone)} className="input" /></Field>
      <Field label="E-mail" className="md:col-span-2"><input name="email" type="email" defaultValue={v(partner.email)} className="input" /></Field>
      <Field label="Chave PIX (para pagar a comissão)" className="md:col-span-3"><input name="pixKey" defaultValue={v(partner.pixKey)} className="input" /></Field>
      <Field label="Observações" className="md:col-span-2"><input name="notes" defaultValue={v(partner.notes)} className="input" /></Field>
      <label className="flex items-center gap-2 self-end pb-2 text-sm md:col-span-1">
        <input type="checkbox" name="active" defaultChecked={partner.active ?? true} /> Ativo
      </label>
      <div className="flex items-center gap-3 md:col-span-6">
        <button className="btn-primary" disabled={pending}>{pending ? "Salvando..." : "Salvar parceiro"}</button>
        <FormError message={state?.error} />
      </div>
    </form>
  );
}
