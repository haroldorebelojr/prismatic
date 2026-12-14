"use client";

import { useState } from "react";
import { useFormAction } from "@/components/use-form-action";
import { Field, FormError } from "@/components/ui";
import { addMovement } from "../actions";

export function MovementForm({ materialId, unit, current }: { materialId: number; unit: string; current: number }) {
  const [state, action, pending] = useFormAction(addMovement);
  const [kind, setKind] = useState("ENTRADA");
  return (
    <form onSubmit={action} className="card grid gap-4 p-6 md:grid-cols-12">
      <input type="hidden" name="materialId" value={materialId} />
      <h2 className="font-semibold md:col-span-12">Movimentar estoque</h2>
      <Field label="Tipo" className="md:col-span-3">
        <select name="kind" value={kind} onChange={(e) => setKind(e.target.value)} className="input">
          <option value="ENTRADA">Entrada avulsa</option>
          <option value="SAIDA">Saída avulsa (perda, amostra)</option>
          <option value="AJUSTE">Ajuste pela contagem</option>
        </select>
      </Field>
      <Field
        label={kind === "AJUSTE" ? `Saldo contado (${unit})` : `Quantidade (${unit})`}
        className="md:col-span-2"
        hint={kind === "AJUSTE" ? `Hoje o sistema tem ${current.toLocaleString("pt-BR")}` : undefined}
      >
        <input name="quantity" inputMode="decimal" required className="input" />
      </Field>
      <Field label={kind === "SAIDA" ? "Motivo *" : "Observação"} className="md:col-span-5">
        <input name="note" className="input" placeholder={kind === "ENTRADA" ? "Ex.: compra no balcão, sobra devolvida" : ""} />
      </Field>
      <div className="flex items-end md:col-span-2">
        <button className="btn-primary w-full" disabled={pending}>{pending ? "Salvando..." : "Lançar"}</button>
      </div>
      <div className="md:col-span-12">
        <FormError message={state?.error} />
        {state?.ok && <span className="text-sm text-emerald-700">Movimento lançado.</span>}
      </div>
    </form>
  );
}
