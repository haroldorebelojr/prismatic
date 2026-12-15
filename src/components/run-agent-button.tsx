"use client";

import { useActionState } from "react";

/** Botão que roda um agente (ação do servidor) e mostra o erro, se houver. */
export function RunAgentButton({ action, label, enabled }: { action: (prev: { error?: string } | undefined) => Promise<{ error?: string } | undefined>; label: string; enabled: boolean }) {
  const [state, run, pending] = useActionState(action, undefined);
  return (
    <form action={run} className="flex items-center gap-3">
      <button className="btn-primary" disabled={!enabled || pending}>{pending ? "Analisando... (até 1 minuto)" : label}</button>
      {state?.error && <span className="text-sm text-red-700">{state.error}</span>}
    </form>
  );
}
