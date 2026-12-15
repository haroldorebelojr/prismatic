"use client";

import { useActionState } from "react";
import { acceptQuote } from "./actions";

export function AcceptForm({ token, name }: { token: string; name: string }) {
  const [state, action, pending] = useActionState(acceptQuote, undefined);
  return (
    <form action={action} className="rounded-lg bg-white p-6 shadow">
      <h2 className="mb-1 text-lg font-semibold">Aprovar este orçamento</h2>
      <p className="mb-4 text-sm text-slate-600">Ao aprovar, programamos a produção e entramos em contato para combinar o pagamento da entrada.</p>
      <input type="hidden" name="token" value={token} />
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex-1 text-sm">
          <span className="mb-1 block text-slate-600">Seu nome</span>
          <input name="name" defaultValue={name} required className="input" />
        </label>
        <label className="flex items-center gap-2 pb-2 text-sm">
          <input type="checkbox" name="agree" required /> Estou de acordo com os valores e condições
        </label>
        <button className="btn-primary" disabled={pending}>{pending ? "Enviando..." : "Aprovar orçamento"}</button>
      </div>
      {state?.error && <p className="mt-3 text-sm text-red-700">{state.error}</p>}
    </form>
  );
}
