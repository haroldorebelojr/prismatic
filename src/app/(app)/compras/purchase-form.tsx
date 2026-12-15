"use client";

import { useMemo, useState, useTransition } from "react";
import { Field, FormError } from "@/components/ui";
import { money, UNIT_LABEL } from "@/lib/format";
import { savePurchase } from "./actions";

type Mat = { id: number; name: string; unit: string; unitCost: string; category: string; supplierId: number | null };
type Line = { key: number; materialId: number; quantity: number; unitCost: number };
type Initial = { id?: number; supplierId: number; expectedDate: string; freight: number; notes: string; items: Omit<Line, "key">[] };

let seq = 1;

export function PurchaseForm({ initial, suppliers, materials }: { initial: Initial; suppliers: { id: number; name: string }[]; materials: Mat[] }) {
  const [p, setP] = useState({ ...initial, items: initial.items.map((i) => ({ ...i, key: seq++ })) });
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const byId = useMemo(() => new Map(materials.map((m) => [m.id, m])), [materials]);
  const groups = useMemo(() => {
    const g = new Map<string, Mat[]>();
    for (const m of materials) g.set(m.category, [...(g.get(m.category) ?? []), m]);
    return [...g.entries()];
  }, [materials]);
  const setLine = (key: number, patch: Partial<Line>) => setP({ ...p, items: p.items.map((i) => (i.key === key ? { ...i, ...patch } : i)) });
  const subtotal = p.items.reduce((s, i) => s + i.quantity * i.unitCost, 0);
  const preferred = materials.filter((m) => m.supplierId === p.supplierId && !p.items.some((i) => i.materialId === m.id));

  const submit = () =>
    start(async () => {
      setError(undefined);
      const r = await savePurchase({
        id: p.id,
        supplierId: p.supplierId,
        expectedDate: p.expectedDate || null,
        freight: p.freight || 0,
        notes: p.notes.trim() || null,
        items: p.items.filter((i) => i.materialId).map(({ materialId, quantity, unitCost }) => ({ materialId, quantity, unitCost })),
      });
      if (r?.error) setError(r.error);
    });

  return (
    <div className="space-y-6">
      <div className="card grid gap-4 p-6 md:grid-cols-12">
        <Field label="Fornecedor *" className="md:col-span-5">
          <select value={p.supplierId || ""} onChange={(e) => setP({ ...p, supplierId: Number(e.target.value) })} className="input">
            <option value="">Escolha...</option>
            {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
        <Field label="Previsão de entrega" className="md:col-span-3">
          <input type="date" value={p.expectedDate} onChange={(e) => setP({ ...p, expectedDate: e.target.value })} className="input" />
        </Field>
        <Field label="Frete (R$)" className="md:col-span-2">
          <input type="number" step="any" min={0} value={p.freight} onChange={(e) => setP({ ...p, freight: Number(e.target.value) })} className="input" />
        </Field>
        <div className="rounded-md bg-indigo-50 p-3 md:col-span-2">
          <div className="text-xs text-indigo-700">Total</div>
          <div className="text-lg font-semibold text-indigo-900">{money(subtotal + (p.freight || 0))}</div>
        </div>
        <Field label="Observações para o fornecedor" className="md:col-span-12">
          <textarea rows={2} value={p.notes} onChange={(e) => setP({ ...p, notes: e.target.value })} className="input" />
        </Field>
      </div>

      <div className="card p-6">
        <h2 className="mb-3 font-semibold">Itens</h2>
        <div className="space-y-2">
          {p.items.map((l) => {
            const m = byId.get(l.materialId);
            return (
              <div key={l.key} className="grid items-end gap-2 md:grid-cols-12">
                <label className="md:col-span-6">
                  <span className="label">Insumo</span>
                  <select value={l.materialId || ""} onChange={(e) => { const mm = byId.get(Number(e.target.value)); setLine(l.key, { materialId: Number(e.target.value), unitCost: mm ? Number(mm.unitCost) : 0 }); }} className="input">
                    <option value="">Escolha o insumo...</option>
                    {groups.map(([cat, ms]) => (
                      <optgroup key={cat} label={cat}>{ms.map((mm) => <option key={mm.id} value={mm.id}>{mm.name}</option>)}</optgroup>
                    ))}
                  </select>
                </label>
                <label className="md:col-span-2">
                  <span className="label">Quantidade {m ? `(${UNIT_LABEL[m.unit]})` : ""}</span>
                  <input type="number" step="any" min={0} value={l.quantity} onChange={(e) => setLine(l.key, { quantity: Number(e.target.value) })} className="input" />
                </label>
                <label className="md:col-span-2">
                  <span className="label">Preço un. (R$)</span>
                  <input type="number" step="any" min={0} value={l.unitCost} onChange={(e) => setLine(l.key, { unitCost: Number(e.target.value) })} className="input" />
                </label>
                <div className="pb-2 text-right text-sm font-medium md:col-span-1">{money(l.quantity * l.unitCost)}</div>
                <button type="button" onClick={() => setP({ ...p, items: p.items.filter((i) => i.key !== l.key) })} className="pb-2 text-sm text-rose-700 hover:underline md:col-span-1">Remover</button>
              </div>
            );
          })}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="button" className="btn-secondary" onClick={() => setP({ ...p, items: [...p.items, { key: seq++, materialId: 0, quantity: 1, unitCost: 0 }] })}>+ Insumo</button>
          {preferred.length > 0 && (
            <span className="text-xs text-slate-500">
              Deste fornecedor:{" "}
              {preferred.slice(0, 8).map((m) => (
                <button key={m.id} type="button" className="mr-2 text-indigo-700 hover:underline" onClick={() => setP({ ...p, items: [...p.items, { key: seq++, materialId: m.id, quantity: 1, unitCost: Number(m.unitCost) }] })}>
                  + {m.name}
                </button>
              ))}
            </span>
          )}
        </div>
        <p className="mt-3 text-xs text-slate-500">O preço vem do custo atual do insumo. Ajuste para o preço combinado; ao receber, o custo do insumo é atualizado (Configurações → Geral).</p>
      </div>

      <div className="flex items-center gap-3">
        <button className="btn-primary" disabled={pending} onClick={submit}>{pending ? "Salvando..." : "Salvar pedido"}</button>
        <FormError message={error} />
      </div>
    </div>
  );
}
