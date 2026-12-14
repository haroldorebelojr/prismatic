"use client";

import { useFormAction } from "@/components/use-form-action";
import { Field, FormError } from "@/components/ui";
import { saveSupplier } from "./actions";

type Supplier = {
  id?: number; name?: string; document?: string | null; contactName?: string | null; phone?: string | null; email?: string | null;
  city?: string | null; supplies?: string | null; leadTimeDays?: number; notes?: string | null; active?: boolean;
};

export function SupplierForm({ supplier = {} }: { supplier?: Supplier }) {
  const [state, action, pending] = useFormAction(saveSupplier);
  const v = (x?: string | null) => x ?? "";
  return (
    <form onSubmit={action} className="card grid gap-4 p-6 md:grid-cols-6">
      {supplier.id && <input type="hidden" name="id" value={supplier.id} />}
      <Field label="Nome / Razão social *" className="md:col-span-4"><input name="name" required defaultValue={v(supplier.name)} className="input" /></Field>
      <Field label="CNPJ / CPF" className="md:col-span-2"><input name="document" defaultValue={v(supplier.document)} className="input" /></Field>
      <Field label="Contato" className="md:col-span-2"><input name="contactName" defaultValue={v(supplier.contactName)} className="input" /></Field>
      <Field label="Telefone / WhatsApp" className="md:col-span-2"><input name="phone" defaultValue={v(supplier.phone)} className="input" /></Field>
      <Field label="E-mail" className="md:col-span-2"><input name="email" type="email" defaultValue={v(supplier.email)} className="input" /></Field>
      <Field label="O que vende" className="md:col-span-3" hint="Ex.: acrílico, ACM, PVC"><input name="supplies" defaultValue={v(supplier.supplies)} className="input" /></Field>
      <Field label="Cidade" className="md:col-span-2"><input name="city" defaultValue={v(supplier.city)} className="input" /></Field>
      <Field label="Prazo de entrega (dias)" className="md:col-span-1"><input name="leadTimeDays" type="number" min={0} defaultValue={supplier.leadTimeDays ?? 3} className="input" /></Field>
      <Field label="Observações" className="md:col-span-5"><textarea name="notes" rows={2} defaultValue={v(supplier.notes)} className="input" /></Field>
      <label className="flex items-center gap-2 self-end pb-2 text-sm md:col-span-1">
        <input type="checkbox" name="active" defaultChecked={supplier.active ?? true} /> Ativo
      </label>
      <div className="flex items-center gap-3 md:col-span-6">
        <button className="btn-primary" disabled={pending}>{pending ? "Salvando..." : "Salvar fornecedor"}</button>
        <FormError message={state?.error} />
      </div>
    </form>
  );
}
