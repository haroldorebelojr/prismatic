"use client";

import { useFormAction } from "@/components/use-form-action";
import { Empty, FormError } from "@/components/ui";
import { money, number, UNIT_LABEL } from "@/lib/format";
import { createFromSuggestion } from "../actions";

type Row = { id: number; name: string; category: string; unit: string; unitCost: number; supplierId: number | null; stock: number; reserved: number; onOrder: number; min: number; buy: number };

export function SuggestionForm({ rows, suppliers }: { rows: Row[]; suppliers: { id: number; name: string }[] }) {
  const [state, action, pending] = useFormAction(createFromSuggestion);
  if (!rows.length) return <div className="card"><Empty>Nada para comprar agora: o estoque cobre as ordens abertas e está acima do mínimo.</Empty></div>;
  return (
    <form onSubmit={action} className="space-y-4">
      <div className="card overflow-x-auto">
        <table className="table">
          <thead>
            <tr><th></th><th>Insumo</th><th className="text-right">Estoque</th><th className="text-right">Reservado</th><th className="text-right">A caminho</th><th className="text-right">Mínimo</th><th className="w-32">Comprar</th><th className="w-56">Fornecedor</th><th className="text-right">Valor</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td><input type="checkbox" name="pick" value={r.id} defaultChecked /></td>
                <td>{r.name}<div className="text-xs text-slate-500">{r.category}</div></td>
                <td className="text-right">{number(r.stock)}</td>
                <td className="text-right text-slate-500">{number(r.reserved)}</td>
                <td className="text-right text-slate-500">{number(r.onOrder)}</td>
                <td className="text-right text-slate-500">{number(r.min)}</td>
                <td><div className="flex items-center gap-1"><input name={`qty_${r.id}`} inputMode="decimal" defaultValue={String(Math.ceil(r.buy * 100) / 100).replace(".", ",")} className="input" /><span className="text-xs text-slate-500">{UNIT_LABEL[r.unit]}</span></div></td>
                <td>
                  <select name={`sup_${r.id}`} defaultValue={r.supplierId ?? ""} className="input">
                    <option value="">Escolha...</option>
                    {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </td>
                <td className="text-right">{money(r.buy * r.unitCost)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center gap-3">
        <button className="btn-primary" disabled={pending}>{pending ? "Criando..." : "Criar pedidos de compra (rascunho, um por fornecedor)"}</button>
        <FormError message={state?.error} />
      </div>
    </form>
  );
}
