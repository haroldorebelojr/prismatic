"use client";

import { useFormAction } from "@/components/use-form-action";
import { FormError } from "@/components/ui";
import { completeDelivery } from "../actions";

export function CompleteForm({ id, contact }: { id: number; contact: string }) {
  const [state, action, pending] = useFormAction(completeDelivery);
  return (
    <form onSubmit={action} className="card grid gap-3 border-emerald-200 p-6 md:grid-cols-6">
      <input type="hidden" name="id" value={id} />
      <h2 className="font-semibold md:col-span-6">Concluir</h2>
      <label className="md:col-span-2"><span className="label">Quem recebeu / conferiu *</span><input name="receivedBy" defaultValue={contact} className="input" /></label>
      <label className="md:col-span-4"><span className="label">Observações da conclusão</span><input name="notes" className="input" placeholder="Ex.: instalado a 4 m, cliente aprovou acendimento" /></label>
      <div className="flex items-center gap-3 md:col-span-6">
        <button className="btn-primary" disabled={pending}>{pending ? "..." : "Marcar como concluída"}</button>
        <FormError message={state?.error} />
      </div>
    </form>
  );
}
