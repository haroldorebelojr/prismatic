"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { Field, FormError } from "@/components/ui";
import { BASIS_LABEL, priceItem, quoteTotals, type Basis, type PricingSettings } from "@/lib/pricing";
import { itemFromProduct, type MaterialRow, type ProductRow } from "@/lib/quote-build";
import { money, number, PRODUCT_TYPE_LABEL, UNIT_LABEL } from "@/lib/format";
import { saveQuote, type QuotePayload } from "./actions";

type Line = { materialId: number; basis: Basis; factor: number };
export type EditorItem = {
  key: string;
  productId: number | null;
  type: string;
  description: string;
  quantity: number;
  widthCm: number;
  heightCm: number;
  linearM: number;
  machineMinutes: number;
  laborMinutes: number;
  extraCost: number;
  marginPercent: number;
  materials: Line[];
  autoTimes: boolean;
  open: boolean;
};
export type EditorQuote = {
  id?: number;
  customerId: number;
  title: string;
  validUntil: string;
  deliveryDays: number | "";
  notes: string;
  discount: number;
  items: EditorItem[];
};

let seq = 0;
const newKey = () => `i${Date.now()}${seq++}`;

type Props = {
  initial: EditorQuote;
  customers: { id: number; name: string }[];
  products: (ProductRow & { description: string | null })[];
  materials: (MaterialRow & { category: string })[];
  settings: PricingSettings & { marginPercent: number };
};

export function QuoteEditor({ initial, customers, products, materials, settings }: Props) {
  const [q, setQ] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const matById = useMemo(() => new Map(materials.map((m) => [m.id, m])), [materials]);
  const prodById = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const groups = useMemo(() => {
    const g = new Map<string, typeof materials>();
    for (const m of materials) g.set(m.category, [...(g.get(m.category) ?? []), m]);
    return [...g.entries()];
  }, [materials]);

  const resolve = (it: EditorItem) =>
    priceItem(
      {
        ...it,
        materials: it.materials.flatMap((l) => {
          const m = matById.get(l.materialId);
          return m ? [{ ...l, name: m.name, unit: m.unit, unitCost: Number(m.unitCost) }] : [];
        }),
      },
      settings,
    );
  const results = q.items.map(resolve);
  const totals = quoteTotals(results, q.discount);

  const updateItem = (key: string, patch: Partial<EditorItem>) =>
    setQ((cur) => ({
      ...cur,
      items: cur.items.map((it) => {
        if (it.key !== key) return it;
        const next = { ...it, ...patch };
        const dimsChanged = "widthCm" in patch || "heightCm" in patch || "linearM" in patch;
        if (dimsChanged && next.autoTimes && next.productId) {
          const p = prodById.get(next.productId);
          if (p) {
            const auto = itemFromProduct(p, matById, next, settings.marginPercent);
            next.machineMinutes = auto.machineMinutes;
            next.laborMinutes = auto.laborMinutes;
          }
        }
        return next;
      }),
    }));

  const applyProduct = (key: string, productId: number) => {
    const p = prodById.get(productId);
    if (!p) return updateItem(key, { productId: null });
    const it = q.items.find((i) => i.key === key)!;
    const base = itemFromProduct(p, matById, it, settings.marginPercent);
    updateItem(key, {
      productId,
      type: p.type,
      description: it.description || p.name,
      machineMinutes: base.machineMinutes,
      laborMinutes: base.laborMinutes,
      marginPercent: base.marginPercent,
      materials: p.materials,
      autoTimes: true,
    });
  };

  const addItem = () =>
    setQ((cur) => ({
      ...cur,
      items: [
        ...cur.items,
        {
          key: newKey(), productId: null, type: "OUTRO", description: "", quantity: 1, widthCm: 0, heightCm: 0, linearM: 0,
          machineMinutes: 0, laborMinutes: 0, extraCost: 0, marginPercent: settings.marginPercent, materials: [], autoTimes: true, open: false,
        },
      ],
    }));

  const save = () => {
    setError(null);
    const payload: QuotePayload = {
      id: q.id,
      customerId: Number(q.customerId),
      title: q.title,
      validUntil: q.validUntil,
      deliveryDays: q.deliveryDays === "" ? undefined : q.deliveryDays,
      notes: q.notes,
      discount: q.discount,
      items: q.items.map(({ key: _k, autoTimes: _a, open: _o, ...it }) => ({
        ...it,
        type: it.type as QuotePayload["items"][number]["type"],
        materials: it.materials.filter((l) => l.materialId),
      })),
    };
    start(async () => {
      const r = await saveQuote(payload);
      if (r?.error) setError(r.error);
    });
  };

  const numInput = (value: number, onChange: (n: number) => void, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <input type="number" step="any" min={0} value={Number.isFinite(value) ? value : 0} onChange={(e) => onChange(Number(e.target.value))} className="input" {...props} />
  );

  return (
    <div className="space-y-6">
      <div className="card grid gap-4 p-6 md:grid-cols-6">
        <Field label="Cliente *" className="md:col-span-3">
          <div className="flex gap-2">
            <select value={q.customerId || ""} onChange={(e) => setQ({ ...q, customerId: Number(e.target.value) })} className="input">
              <option value="">Escolha o cliente...</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <Link href="/clientes/novo?voltar=orcamento" className="btn-secondary whitespace-nowrap">+ Novo</Link>
          </div>
        </Field>
        <Field label="Título" className="md:col-span-3">
          <input value={q.title} onChange={(e) => setQ({ ...q, title: e.target.value })} placeholder="Ex.: Neon da fachada" className="input" />
        </Field>
        <Field label="Válido até" className="md:col-span-2">
          <input type="date" value={q.validUntil} onChange={(e) => setQ({ ...q, validUntil: e.target.value })} className="input" />
        </Field>
        <Field label="Prazo de entrega (dias úteis)" className="md:col-span-2">
          <input type="number" min={0} value={q.deliveryDays} onChange={(e) => setQ({ ...q, deliveryDays: e.target.value === "" ? "" : Number(e.target.value) })} className="input" />
        </Field>
      </div>

      {q.items.map((it, idx) => {
        const r = results[idx];
        return (
          <div key={it.key} className="card p-6">
            <div className="mb-4 flex items-start justify-between gap-4">
              <h3 className="font-semibold">Item {idx + 1}</h3>
              <button type="button" className="text-sm text-rose-700 hover:underline" onClick={() => setQ({ ...q, items: q.items.filter((i) => i.key !== it.key) })}>Remover item</button>
            </div>
            <div className="grid gap-4 md:grid-cols-12">
              <Field label="Produto (modelo de cálculo)" className="md:col-span-5">
                <select value={it.productId ?? ""} onChange={(e) => applyProduct(it.key, Number(e.target.value))} className="input">
                  <option value="">Item avulso (sem modelo)</option>
                  {Object.entries(PRODUCT_TYPE_LABEL).map(([type, label]) => {
                    const ps = products.filter((p) => p.type === type);
                    return ps.length ? <optgroup key={type} label={label}>{ps.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</optgroup> : null;
                  })}
                </select>
              </Field>
              <Field label="Descrição no orçamento *" className="md:col-span-7">
                <input value={it.description} onChange={(e) => updateItem(it.key, { description: e.target.value })} className="input" />
              </Field>
              <Field label="Quantidade" className="md:col-span-2">{numInput(it.quantity, (n) => updateItem(it.key, { quantity: n }))}</Field>
              <Field label="Largura (cm)" className="md:col-span-2">{numInput(it.widthCm, (n) => updateItem(it.key, { widthCm: n }))}</Field>
              <Field label="Altura (cm)" className="md:col-span-2">{numInput(it.heightCm, (n) => updateItem(it.key, { heightCm: n }))}</Field>
              <Field label="Metros lineares" className="md:col-span-2" hint="Neon, perímetro da letra">{numInput(it.linearM, (n) => updateItem(it.key, { linearM: n }))}</Field>
              <div className="rounded-md bg-indigo-50 p-3 md:col-span-4">
                <div className="text-xs text-indigo-700">Preço unitário · total</div>
                <div className="text-lg font-semibold text-indigo-900">{money(r.unitPrice)} · {money(r.totalPrice)}</div>
                <div className="text-xs text-slate-500">Custo {money(r.unitCost)} / un · área {number(r.areaM2)} m²</div>
              </div>
            </div>

            <button type="button" className="mt-4 text-sm text-indigo-700 hover:underline" onClick={() => updateItem(it.key, { open: !it.open })}>
              {it.open ? "▾ Ocultar composição de custo" : "▸ Ver e ajustar composição de custo"}
            </button>

            {it.open && (
              <div className="mt-4 space-y-4 border-t border-slate-100 pt-4">
                <div className="grid gap-4 md:grid-cols-4">
                  <Field label="Minutos de máquina">{numInput(it.machineMinutes, (n) => updateItem(it.key, { machineMinutes: n, autoTimes: false }))}</Field>
                  <Field label="Minutos de mão de obra">{numInput(it.laborMinutes, (n) => updateItem(it.key, { laborMinutes: n, autoTimes: false }))}</Field>
                  <Field label="Custo extra por unidade (R$)" hint="Terceiros, frete, instalação">{numInput(it.extraCost, (n) => updateItem(it.key, { extraCost: n }))}</Field>
                  <Field label="Margem (%)">{numInput(it.marginPercent, (n) => updateItem(it.key, { marginPercent: n }))}</Field>
                </div>
                <table className="table">
                  <thead><tr><th>Insumo</th><th>Fator</th><th>Base</th><th className="text-right">Consumo</th><th className="text-right">Custo</th><th /></tr></thead>
                  <tbody>
                    {it.materials.map((l, li) => {
                      const m = matById.get(l.materialId);
                      const rm = r.materials.find((x) => x.materialId === l.materialId && x.basis === l.basis && x.factor === l.factor);
                      const setL = (patch: Partial<Line>) => updateItem(it.key, { materials: it.materials.map((x, j) => (j === li ? { ...x, ...patch } : x)) });
                      return (
                        <tr key={li}>
                          <td className="min-w-64">
                            <select value={l.materialId || ""} onChange={(e) => setL({ materialId: Number(e.target.value) })} className="input">
                              <option value="">Escolha...</option>
                              {groups.map(([cat, ms]) => <optgroup key={cat} label={cat}>{ms.map((mm) => <option key={mm.id} value={mm.id}>{mm.name}</option>)}</optgroup>)}
                            </select>
                          </td>
                          <td className="w-24">{numInput(l.factor, (n) => setL({ factor: n }))}</td>
                          <td className="w-44">
                            <select value={l.basis} onChange={(e) => setL({ basis: e.target.value as Basis })} className="input">
                              {(Object.keys(BASIS_LABEL) as Basis[]).map((b) => <option key={b} value={b}>{BASIS_LABEL[b]}</option>)}
                            </select>
                          </td>
                          <td className="whitespace-nowrap text-right">{rm ? `${number(rm.consumption)} ${UNIT_LABEL[m?.unit ?? ""] ?? ""}` : "—"}</td>
                          <td className="whitespace-nowrap text-right">{rm ? money(rm.cost) : "—"}</td>
                          <td><button type="button" className="text-rose-700" onClick={() => updateItem(it.key, { materials: it.materials.filter((_, j) => j !== li) })}>✕</button></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <button type="button" className="btn-secondary" onClick={() => updateItem(it.key, { materials: [...it.materials, { materialId: 0, basis: "AREA", factor: 1 }] })}>+ Insumo</button>
                <dl className="grid gap-2 text-sm sm:grid-cols-3 lg:grid-cols-6">
                  {[["Insumos", r.materialCost], ["Perda", r.wasteCost], ["Máquina", r.machineCost], ["Mão de obra", r.laborCost], ["Extras", r.extraCost], ["Custo unitário", r.unitCost]].map(([k, v]) => (
                    <div key={k as string} className="rounded-md bg-slate-50 p-2"><dt className="text-xs text-slate-500">{k}</dt><dd className="font-medium">{money(v as number)}</dd></div>
                  ))}
                </dl>
              </div>
            )}
          </div>
        );
      })}

      <button type="button" onClick={addItem} className="btn-secondary">+ Adicionar item</button>

      <div className="card grid gap-6 p-6 md:grid-cols-2">
        <Field label="Observações para o cliente">
          <textarea rows={4} value={q.notes} onChange={(e) => setQ({ ...q, notes: e.target.value })} className="input" />
        </Field>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between"><span>Subtotal</span><span>{money(totals.subtotal)}</span></div>
          <div className="flex items-center justify-between gap-4">
            <span>Desconto (R$)</span>
            <div className="w-36">{numInput(q.discount, (n) => setQ({ ...q, discount: n }))}</div>
          </div>
          <div className="flex justify-between border-t pt-2 text-lg font-semibold"><span>Total</span><span>{money(totals.total)}</span></div>
          <div className="flex justify-between text-slate-500"><span>Custo estimado</span><span>{money(totals.totalCost)}</span></div>
          <div className="flex justify-between text-slate-500">
            <span>Resultado bruto (antes de impostos e comissão)</span>
            <span className={totals.profit < 0 ? "text-rose-700" : "text-emerald-700"}>{money(totals.profit)}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button type="button" onClick={save} disabled={pending} className="btn-primary">{pending ? "Salvando..." : "Salvar orçamento"}</button>
        <FormError message={error} />
      </div>
    </div>
  );
}
