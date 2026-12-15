"use client";

import { useFormAction } from "@/components/use-form-action";
import { useMemo, useState } from "react";
import { Field, FormError } from "@/components/ui";
import { BASIS_LABEL, type Basis, type PricingSettings, priceItem } from "@/lib/pricing";
import { itemFromProduct, type MaterialRow } from "@/lib/quote-build";
import { money, PRODUCT_TYPE_LABEL, UNIT_LABEL } from "@/lib/format";
import { saveProduct } from "./actions";
import { FISCAL_SUGGESTION } from "@/lib/fiscal";

type Line = { materialId: number; basis: Basis; factor: number };
type Product = {
  id?: number; name?: string; type?: string; description?: string | null; materials?: Line[];
  machineMinutesFixed?: string; machineMinutesPerM2?: string; machineMinutesPerM?: string;
  laborMinutesFixed?: string; laborMinutesPerM2?: string; laborMinutesPerM?: string;
  marginPercent?: string | null; active?: boolean;
  ncm?: string | null; cfop?: string | null; serviceCode?: string | null;
};

const DEFAULT_BASIS: Record<string, Basis> = { M2: "AREA", M: "LINEAR", UN: "UNIT", KG: "UNIT", L: "UNIT" };

export function ProductForm({
  product = {},
  materials,
  settings,
}: {
  product?: Product;
  materials: (MaterialRow & { category: string })[];
  settings: PricingSettings & { marginPercent: number };
}) {
  const [state, action, pending] = useFormAction(saveProduct);
  const [lines, setLines] = useState<Line[]>(product.materials ?? []);
  const [times, setTimes] = useState({
    machineMinutesFixed: Number(product.machineMinutesFixed ?? 0),
    machineMinutesPerM2: Number(product.machineMinutesPerM2 ?? 0),
    machineMinutesPerM: Number(product.machineMinutesPerM ?? 0),
    laborMinutesFixed: Number(product.laborMinutesFixed ?? 0),
    laborMinutesPerM2: Number(product.laborMinutesPerM2 ?? 0),
    laborMinutesPerM: Number(product.laborMinutesPerM ?? 0),
  });
  const [margin, setMargin] = useState(product.marginPercent ?? "");
  const [ptype, setPtype] = useState(product.type ?? "CORTE_LASER");
  const [fiscal, setFiscal] = useState({ ncm: product.ncm ?? "", cfop: product.cfop ?? "", serviceCode: product.serviceCode ?? "" });
  const suggestion = FISCAL_SUGGESTION[ptype];
  const [sim, setSim] = useState({ widthCm: 100, heightCm: 50, linearM: 3 });
  const byId = useMemo(() => new Map(materials.map((m) => [m.id, m])), [materials]);
  const groups = useMemo(() => {
    const g = new Map<string, typeof materials>();
    for (const m of materials) g.set(m.category, [...(g.get(m.category) ?? []), m]);
    return [...g.entries()];
  }, [materials]);

  const preview = useMemo(() => {
    const p = {
      id: 0, name: "", type: "",
      materials: lines.filter((l) => l.materialId),
      machineMinutesFixed: String(times.machineMinutesFixed), machineMinutesPerM2: String(times.machineMinutesPerM2), machineMinutesPerM: String(times.machineMinutesPerM),
      laborMinutesFixed: String(times.laborMinutesFixed), laborMinutesPerM2: String(times.laborMinutesPerM2), laborMinutesPerM: String(times.laborMinutesPerM),
      marginPercent: margin === "" ? null : String(margin).replace(",", "."),
    };
    return priceItem(itemFromProduct(p, byId, { quantity: 1, ...sim }, settings.marginPercent), settings);
  }, [lines, times, margin, sim, byId, settings]);

  const setLine = (i: number, patch: Partial<Line>) => setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const timeInput = (k: keyof typeof times) => (
    <input type="number" step="any" min={0} name={k} value={times[k]} onChange={(e) => setTimes({ ...times, [k]: Number(e.target.value) })} className="input" />
  );

  return (
    <form onSubmit={action} className="space-y-6">
      {product.id && <input type="hidden" name="id" value={product.id} />}
      <input type="hidden" name="materials" value={JSON.stringify(lines.filter((l) => l.materialId))} />

      <div className="card grid gap-4 p-6 md:grid-cols-6">
        <Field label="Nome *" className="md:col-span-4">
          <input name="name" required defaultValue={product.name} className="input" />
        </Field>
        <Field label="Tipo *" className="md:col-span-2">
          <select name="type" value={ptype} onChange={(e) => setPtype(e.target.value)} className="input">
            {Object.entries(PRODUCT_TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </Field>
        <Field label="Descrição (aparece no orçamento)" className="md:col-span-6">
          <textarea name="description" rows={2} defaultValue={product.description ?? ""} className="input" />
        </Field>
        <Field label="Margem própria (%)" className="md:col-span-2" hint={`Vazio = padrão (${settings.marginPercent}%)`}>
          <input name="marginPercent" inputMode="decimal" value={margin} onChange={(e) => setMargin(e.target.value)} className="input" />
        </Field>
        <label className="flex items-center gap-2 self-end pb-2 text-sm md:col-span-2">
          <input type="checkbox" name="active" defaultChecked={product.active ?? true} /> Ativo
        </label>
      </div>

      <div className="card grid gap-4 p-6 md:grid-cols-6">
        <h2 className="font-semibold md:col-span-6">Dados fiscais (para a nota)</h2>
        <Field label="NCM (mercadoria)" className="md:col-span-2"><input name="ncm" value={fiscal.ncm} onChange={(e) => setFiscal({ ...fiscal, ncm: e.target.value })} className="input" placeholder="0000.00.00" /></Field>
        <Field label="CFOP" className="md:col-span-1"><input name="cfop" value={fiscal.cfop} onChange={(e) => setFiscal({ ...fiscal, cfop: e.target.value })} className="input" placeholder="5101" /></Field>
        <Field label="Código de serviço (LC 116)" className="md:col-span-2" hint="Preencha se este item sai em nota de serviço (NFS-e)"><input name="serviceCode" value={fiscal.serviceCode} onChange={(e) => setFiscal({ ...fiscal, serviceCode: e.target.value })} className="input" placeholder="24.01" /></Field>
        <div className="flex items-end md:col-span-1">
          {suggestion && (suggestion.ncm || suggestion.serviceCode) && (
            <button type="button" className="btn-secondary w-full" onClick={() => setFiscal({ ncm: suggestion.ncm ?? "", cfop: suggestion.cfop ?? "", serviceCode: suggestion.serviceCode ?? "" })}>Usar sugestão</button>
          )}
        </div>
        {suggestion && <p className="text-xs text-slate-500 md:col-span-6">Sugestão para {PRODUCT_TYPE_LABEL[ptype]}: {[suggestion.ncm && `NCM ${suggestion.ncm}`, suggestion.cfop && `CFOP ${suggestion.cfop}`, suggestion.serviceCode && `serviço ${suggestion.serviceCode}`].filter(Boolean).join(" · ")}. {suggestion.note} Confirme com o seu contador.</p>}
      </div>

      <div className="card p-6">
        <h2 className="mb-1 font-semibold">Insumos consumidos</h2>
        <p className="mb-4 text-sm text-slate-500">
          Consumo = fator × base. Ex.: acrílico “1 por m² da peça”, neon “1,1 por metro linear” (10% de sobra), fonte “1 por unidade”.
        </p>
        <div className="space-y-2">
          {lines.map((l, i) => {
            const m = byId.get(l.materialId);
            return (
              <div key={i} className="grid items-center gap-2 md:grid-cols-12">
                <select value={l.materialId || ""} onChange={(e) => {
                  const mat = byId.get(Number(e.target.value));
                  setLine(i, { materialId: Number(e.target.value), basis: mat ? DEFAULT_BASIS[mat.unit] : l.basis });
                }} className="input md:col-span-6">
                  <option value="">Escolha o insumo...</option>
                  {groups.map(([cat, ms]) => (
                    <optgroup key={cat} label={cat}>
                      {ms.map((mm) => <option key={mm.id} value={mm.id}>{mm.name} ({money(mm.unitCost)}/{UNIT_LABEL[mm.unit]})</option>)}
                    </optgroup>
                  ))}
                </select>
                <input type="number" step="any" min={0} value={l.factor} onChange={(e) => setLine(i, { factor: Number(e.target.value) })} className="input md:col-span-2" title="Fator" />
                <select value={l.basis} onChange={(e) => setLine(i, { basis: e.target.value as Basis })} className="input md:col-span-3">
                  {(Object.keys(BASIS_LABEL) as Basis[]).map((b) => <option key={b} value={b}>{m ? `${UNIT_LABEL[m.unit]} ` : ""}{BASIS_LABEL[b]}</option>)}
                </select>
                <button type="button" onClick={() => setLines(lines.filter((_, j) => j !== i))} className="btn-secondary md:col-span-1" aria-label="Remover">✕</button>
              </div>
            );
          })}
        </div>
        <button type="button" onClick={() => setLines([...lines, { materialId: 0, basis: "AREA", factor: 1 }])} className="btn-secondary mt-3">+ Adicionar insumo</button>
      </div>

      <div className="card grid gap-4 p-6 md:grid-cols-3">
        <h2 className="font-semibold md:col-span-3">Tempos (minutos)</h2>
        <Field label="Máquina: fixo por peça">{timeInput("machineMinutesFixed")}</Field>
        <Field label="Máquina: por m²">{timeInput("machineMinutesPerM2")}</Field>
        <Field label="Máquina: por metro linear">{timeInput("machineMinutesPerM")}</Field>
        <Field label="Mão de obra: fixo por peça">{timeInput("laborMinutesFixed")}</Field>
        <Field label="Mão de obra: por m²">{timeInput("laborMinutesPerM2")}</Field>
        <Field label="Mão de obra: por metro linear">{timeInput("laborMinutesPerM")}</Field>
      </div>

      <div className="card p-6">
        <h2 className="mb-3 font-semibold">Simular preço</h2>
        <div className="mb-4 grid max-w-xl grid-cols-3 gap-3">
          <Field label="Largura (cm)"><input type="number" step="any" value={sim.widthCm} onChange={(e) => setSim({ ...sim, widthCm: Number(e.target.value) })} className="input" /></Field>
          <Field label="Altura (cm)"><input type="number" step="any" value={sim.heightCm} onChange={(e) => setSim({ ...sim, heightCm: Number(e.target.value) })} className="input" /></Field>
          <Field label="Metros lineares"><input type="number" step="any" value={sim.linearM} onChange={(e) => setSim({ ...sim, linearM: Number(e.target.value) })} className="input" /></Field>
        </div>
        <dl className="grid gap-2 text-sm sm:grid-cols-3 lg:grid-cols-6">
          {[
            ["Insumos", preview.materialCost], ["Perda", preview.wasteCost], ["Máquina", preview.machineCost],
            ["Mão de obra", preview.laborCost], ["Custo", preview.unitCost], ["Preço sugerido", preview.unitPrice],
          ].map(([k, v]) => (
            <div key={k as string} className="rounded-md bg-slate-50 p-3">
              <dt className="text-xs text-slate-500">{k}</dt>
              <dd className={`font-semibold ${k === "Preço sugerido" ? "text-indigo-700" : ""}`}>{money(v as number)}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="flex items-center gap-3">
        <button className="btn-primary" disabled={pending}>{pending ? "Salvando..." : "Salvar produto"}</button>
        <FormError message={state?.error} />
      </div>
    </form>
  );
}
