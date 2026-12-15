"use client";

import { useFormAction } from "@/components/use-form-action";
import { FormError } from "@/components/ui";
import { number, UNIT_LABEL } from "@/lib/format";
import { receiveItems } from "../actions";

type Item = { id: number; name: string; unit: string; quantity: number; receivedQty: number; unitCost: number };

export function ReceiveForm({ id, items }: { id: number; items: Item[] }) {
  const [state, action, pending] = useFormAction(receiveItems);
  const open = items.filter((i) => i.quantity > i.receivedQty);
  return (
    <form onSubmit={action} className="card p-6">
      <input type="hidden" name="id" value={id} />
      <h2 className="mb-1 font-semibold">Receber mercadoria</h2>
      <p className="mb-4 text-sm text-slate-500">Confira o que chegou. Já vem preenchido com o que falta; mude se veio menos ou se o preço da nota for outro.</p>
      <table className="table">
        <thead><tr><th>Insumo</th><th className="text-right">Falta</th><th className="w-40">Chegou</th><th className="w-40">Preço un. da nota</th></tr></thead>
        <tbody>
          {open.map((i) => (
            <tr key={i.id}>
              <td>{i.name}</td>
              <td className="text-right">{number(i.quantity - i.receivedQty)} {UNIT_LABEL[i.unit]}</td>
              <td><input name={`qty_${i.id}`} inputMode="decimal" defaultValue={String(i.quantity - i.receivedQty).replace(".", ",")} className="input" /></td>
              <td><input name={`cost_${i.id}`} inputMode="decimal" defaultValue={String(i.unitCost).replace(".", ",")} className="input" /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-4 flex items-center gap-3">
        <button className="btn-primary" disabled={pending}>{pending ? "Lançando..." : "Dar entrada no estoque"}</button>
        <FormError message={state?.error} />
      </div>
    </form>
  );
}
