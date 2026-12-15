"use client";

import { useFormAction } from "@/components/use-form-action";
import { Field, FormError } from "@/components/ui";
import { saveCustomer } from "./actions";

type Customer = {
  id?: number;
  name?: string;
  document?: string | null;
  contactName?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  zipCode?: string | null;
  stateRegistration?: string | null;
  municipalRegistration?: string | null;
  notes?: string | null;
};

export function CustomerForm({ customer = {}, returnTo }: { customer?: Customer; returnTo?: string }) {
  const [state, action, pending] = useFormAction(saveCustomer);
  const v = (x?: string | null) => x ?? "";
  return (
    <form onSubmit={action} className="card grid gap-4 p-6 md:grid-cols-6">
      {customer.id && <input type="hidden" name="id" value={customer.id} />}
      {returnTo && <input type="hidden" name="returnTo" value={returnTo} />}
      <Field label="Nome / Razão social *" className="md:col-span-4">
        <input name="name" required defaultValue={v(customer.name)} className="input" />
      </Field>
      <Field label="CPF / CNPJ" className="md:col-span-2">
        <input name="document" defaultValue={v(customer.document)} className="input" />
      </Field>
      <Field label="Contato" className="md:col-span-2">
        <input name="contactName" defaultValue={v(customer.contactName)} className="input" />
      </Field>
      <Field label="Telefone / WhatsApp" className="md:col-span-2">
        <input name="phone" defaultValue={v(customer.phone)} className="input" />
      </Field>
      <Field label="E-mail" className="md:col-span-2">
        <input name="email" type="email" defaultValue={v(customer.email)} className="input" />
      </Field>
      <Field label="Endereço" className="md:col-span-4">
        <input name="address" defaultValue={v(customer.address)} className="input" />
      </Field>
      <Field label="Cidade" className="md:col-span-1">
        <input name="city" defaultValue={v(customer.city)} className="input" />
      </Field>
      <Field label="UF" className="md:col-span-1">
        <input name="state" maxLength={2} defaultValue={v(customer.state)} className="input uppercase" />
      </Field>
      <Field label="CEP" className="md:col-span-2">
        <input name="zipCode" defaultValue={v(customer.zipCode)} className="input" placeholder="00000-000" />
      </Field>
      <Field label="Inscrição estadual" className="md:col-span-2" hint="Vazio = isento / pessoa física">
        <input name="stateRegistration" defaultValue={v(customer.stateRegistration)} className="input" />
      </Field>
      <Field label="Inscrição municipal" className="md:col-span-2">
        <input name="municipalRegistration" defaultValue={v(customer.municipalRegistration)} className="input" />
      </Field>
      <Field label="Observações" className="md:col-span-6">
        <textarea name="notes" rows={3} defaultValue={v(customer.notes)} className="input" />
      </Field>
      <div className="flex items-center gap-3 md:col-span-6">
        <button className="btn-primary" disabled={pending}>{pending ? "Salvando..." : "Salvar cliente"}</button>
        <FormError message={state?.error} />
      </div>
    </form>
  );
}
