"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Field, FormError } from "@/components/ui";
import { BASIS_LABEL, priceItem, quoteTotals, type Basis, type ItemResult, type PricingSettings } from "@/lib/pricing";
import { itemFromProduct, type MaterialRow, type ProductRow } from "@/lib/quote-build";
import { money, number, PRODUCT_TYPE_LABEL, UNIT_LABEL } from "@/lib/format";
import { LIGHTING_LABEL, type InstallConfig, type LetterConfig } from "@/lib/calc-config";
import { defaultCutServiceInput, defaultInstallInput, defaultLetterInput, defaultOutsourcedInput, defaultRentalInput, deriveCalcItem, type CalcContext, type CutServiceInput, type DerivedItem, type ItemCalc, type OutsourcedInput, type RentalInput } from "@/lib/item-calc";
import type { InstallInput } from "@/lib/install";
import type { LetterInput, MaterialInfo } from "@/lib/letter";
import type { LimitedPreviewItem } from "@/lib/quote-limited";
import { previewQuote, saveQuote, type QuotePayload } from "./actions";
import { InstallPanel, LetterPanel } from "./calc-panels";
import { CutServicePanel, OutsourcedPanel, RentalPanel } from "./extra-panels";

type Line = { materialId: number; basis: Basis; factor: number };
export type EditorItem = {
  key: string;
  /** id do item gravado, ao editar */
  sourceItemId?: number;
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
  /** Calculadora de letra caixa ou instalação; null = produto do catálogo ou avulso. */
  calc: ItemCalc | null;
  passThroughCost: number;
  passThroughMarginPercent: number;
  /** Preço fechado por unidade (locação): vem da calculadora. */
  fixedUnitPrice?: number;
  /** Descrição ainda gerada automaticamente (o vendedor não editou). */
  autoDesc?: boolean;
};
export type EditorQuote = {
  id?: number;
  customerId: number;
  title: string;
  validUntil: string;
  deliveryDays: number | "";
  notes: string;
  discount: number;
  partnerId: number | null;
  partnerCommissionPercent: number;
  internalNotes: string;
  items: EditorItem[];
};

const KIND_VALUE: Record<ItemCalc["kind"], string> = { LETRA_CAIXA: "LETRA", INSTALACAO: "INST", LOCACAO: "LOC", TERCEIRIZADO: "TERC", CORTE_TERCEIROS: "CORTE" };

/** Na tela do operador os custos não existem: só preço e medidas, vindos do servidor. */
const limitedResult = (p?: LimitedPreviewItem): ItemResult => ({
  areaM2: p?.areaM2 ?? 0, unitPrice: p?.unitPrice ?? 0, totalPrice: p?.totalPrice ?? 0,
  materials: [], materialCost: 0, wasteCost: 0, machineCost: 0, laborCost: 0, extraCost: 0, passThroughCost: 0, unitCost: 0, totalCost: 0, deductionsPercent: 0,
});

let seq = 0;
const newKey = () => `i${Date.now()}${seq++}`;

type Props = {
  initial: EditorQuote;
  customers: { id: number; name: string }[];
  products: (ProductRow & { description: string | null })[];
  materials: (MaterialRow & { category: string; letterParts: string[] })[];
  settings: PricingSettings & { marginPercent: number };
  calcConfig: { letter: LetterConfig; install: InstallConfig };
  partners: { id: number; name: string; kind: string | null; commissionPercent: string }[];
  suppliers: { id: number; name: string }[];
  /** Operador de orçamento: não vê custos, margens nem comissões. */
  limited?: boolean;
  /** Desconto máximo (% do subtotal) para o perfil; null = sem limite. */
  maxDiscountPercent?: number | null;
};

export function QuoteEditor({ initial, customers, products, materials, settings: baseSettings, calcConfig, partners, suppliers, limited = false, maxDiscountPercent = null }: Props) {
  const [q, setQ] = useState(initial);
  // a comissão do parceiro entra no preço, como a comissão de venda
  const settings = { ...baseSettings, partnerCommissionPercent: q.partnerId ? q.partnerCommissionPercent : 0 };
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const matById = useMemo(() => new Map(materials.map((m) => [m.id, m])), [materials]);
  const prodById = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const groups = useMemo(() => {
    const g = new Map<string, typeof materials>();
    for (const m of materials) g.set(m.category, [...(g.get(m.category) ?? []), m]);
    return [...g.entries()];
  }, [materials]);

  const matInfo = useMemo(
    () => new Map<number, MaterialInfo>(materials.map((m) => [m.id, { id: m.id, name: m.name, unit: m.unit, unitCost: Number(m.unitCost) }])),
    [materials],
  );
  const ctx: CalcContext = { letter: calcConfig.letter, install: calcConfig.install, materials: matInfo, laborHourCost: settings.laborHourCost };

  /** Para itens de calculadora, insumos, tempos e custos vêm da calculadora. */
  const effective = (it: EditorItem): { it: EditorItem; derived: DerivedItem | null } => {
    if (!it.calc) return { it, derived: null };
    const d = deriveCalcItem(it.calc, ctx);
    return {
      it: {
        ...it,
        materials: d.materials.map((m) => ({ materialId: m.materialId, basis: m.basis, factor: m.factor })),
        machineMinutes: d.machineMinutes,
        laborMinutes: d.laborMinutes,
        extraCost: d.extraCost,
        passThroughCost: d.passThroughCost,
        passThroughMarginPercent: d.passThroughMarginPercent,
        fixedUnitPrice: d.fixedUnitPrice ?? 0,
        widthCm: 0,
        heightCm: 0,
        linearM: 0,
      },
      derived: d,
    };
  };

  const calcDescription = (c: ItemCalc): string => {
    switch (c.kind) {
      case "LETRA_CAIXA":
        return `Letra caixa${c.input.text.trim() ? ` “${c.input.text.trim()}”` : ""}, ${c.input.heightCm} cm de altura, iluminação ${LIGHTING_LABEL[c.input.lighting].toLowerCase()}`;
      case "INSTALACAO":
        return `Instalação: ${calcConfig.install.positions[c.input.positionIndex]?.name.toLowerCase() ?? ""}, ${c.input.heightM} m de altura`;
      case "LOCACAO":
        return `Locação${c.input.equipment.trim() ? `: ${c.input.equipment.trim()}` : " de equipamento"}, ${c.input.days} ${c.input.days === 1 ? "diária" : "diárias"}${c.input.deposit ? ` (caução de R$ ${c.input.deposit.toLocaleString("pt-BR")} devolvida no retorno)` : ""}`;
      case "TERCEIRIZADO":
        return c.input.service.trim() || "Serviço terceirizado";
      case "CORTE_TERCEIROS":
        return `Corte a laser${c.input.ownMaterialId ? " com material" : " (material do cliente)"}, ${c.input.cutMeters} m de corte`;
    }
  };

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
  // Operador: a prévia vem do servidor. Guardada por item, para o painel não sumir enquanto recalcula.
  const [preview, setPreview] = useState<Record<string, { kind?: ItemCalc["kind"]; p: LimitedPreviewItem }>>({});
  const [previewState, setPreviewState] = useState<{ busy: boolean; error: string | null }>({ busy: limited, error: null });
  const limitedView = (it: EditorItem): { it: EditorItem; derived: DerivedItem | null } => {
    const hit = preview[it.key];
    if (!it.calc || !hit || hit.kind !== it.calc.kind) return { it, derived: null };
    const zero = { materials: [], laborMinutes: 0, extraCost: 0, passThroughCost: 0, passThroughMarginPercent: 0 };
    return { it: { ...it, machineMinutes: hit.p.machineMinutes }, derived: { ...zero, machineMinutes: hit.p.machineMinutes, letter: hit.p.letter, install: hit.p.install } };
  };
  const views = q.items.map(limited ? limitedView : effective);
  const results = views.map((v) => (limited ? limitedResult(preview[v.it.key]?.p) : resolve(v.it)));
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

  const updateCalc = (key: string, patch: Partial<LetterInput> | Partial<InstallInput> | Partial<RentalInput> | Partial<OutsourcedInput> | Partial<CutServiceInput>) =>
    setQ((cur) => ({
      ...cur,
      items: cur.items.map((it) => {
        if (it.key !== key || !it.calc) return it;
        const calc = { ...it.calc, input: { ...it.calc.input, ...patch } } as ItemCalc;
        return { ...it, calc, description: it.autoDesc ? calcDescription(calc) : it.description };
      }),
    }));

  const startCalc = (key: string, kind: ItemCalc["kind"]) => {
    let calc: ItemCalc;
    if (kind === "LETRA_CAIXA") {
      calc = { kind, input: defaultLetterInput(calcConfig.letter) };
    } else if (kind === "LOCACAO") {
      calc = { kind, input: defaultRentalInput() };
    } else if (kind === "TERCEIRIZADO") {
      calc = { kind, input: defaultOutsourcedInput() };
    } else if (kind === "CORTE_TERCEIROS") {
      calc = { kind, input: defaultCutServiceInput() };
    } else {
      // Puxa peças e área da primeira letra caixa do orçamento, se houver.
      const letterView = views.find((v) => v.derived?.letter);
      const l = letterView?.derived?.letter;
      calc = { kind: "INSTALACAO", input: defaultInstallInput(calcConfig.install, l ? { pieces: l.letters, areaM2: l.frontAreaM2 } : undefined) };
    }
    updateItem(key, {
      calc,
      productId: null,
      type: kind,
      description: calcDescription(calc),
      autoDesc: true,
      marginPercent: settings.marginPercent,
      materials: [],
      autoTimes: false,
    });
  };

  const onKindChange = (key: string, value: string) => {
    if (value === "LETRA") return startCalc(key, "LETRA_CAIXA");
    if (value === "INST") return startCalc(key, "INSTALACAO");
    if (value === "LOC") return startCalc(key, "LOCACAO");
    if (value === "TERC") return startCalc(key, "TERCEIRIZADO");
    if (value === "CORTE") return startCalc(key, "CORTE_TERCEIROS");
    applyProduct(key, Number(value));
  };

  const applyProduct = (key: string, productId: number) => {
    const p = prodById.get(productId);
    if (!p) return updateItem(key, { productId: null, calc: null, type: "OUTRO", passThroughCost: 0, passThroughMarginPercent: 0 });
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
      calc: null,
      extraCost: 0,
      passThroughCost: 0,
      passThroughMarginPercent: 0,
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
          calc: null, passThroughCost: 0, passThroughMarginPercent: 0,
        },
      ],
    }));

  const buildPayload = (): QuotePayload => ({
    id: q.id,
    customerId: Number(q.customerId),
    title: q.title,
    validUntil: q.validUntil,
    deliveryDays: q.deliveryDays === "" ? undefined : q.deliveryDays,
    notes: q.notes,
    discount: q.discount,
    partnerId: q.partnerId,
    partnerCommissionPercent: q.partnerCommissionPercent,
    internalNotes: q.internalNotes,
    items: views.map(({ it: { key: _k, autoTimes: _a, open: _o, autoDesc: _d, ...it } }) => ({
      ...it,
      type: it.type as QuotePayload["items"][number]["type"],
      materials: it.materials.filter((l) => l.materialId),
    })),
  });

  // Pede os preços ao servidor um instante depois da última mudança; respostas atrasadas são ignoradas.
  const previewKey = limited ? JSON.stringify([q.partnerId, q.items.map((i) => [i.key, i.productId, i.quantity, i.widthCm, i.heightCm, i.linearM, i.calc])]) : "";
  const request = useRef(0);
  useEffect(() => {
    if (!limited) return;
    const n = ++request.current;
    const keys = q.items.map((i) => ({ key: i.key, kind: i.calc?.kind }));
    const payload = buildPayload();
    const timer = setTimeout(async () => {
      setPreviewState({ busy: true, error: null });
      try {
        const r = await previewQuote(payload);
        if (n !== request.current) return;
        if ("error" in r) return setPreviewState({ busy: false, error: r.error });
        setPreview(Object.fromEntries(keys.map(({ key, kind }, i) => [key, { kind, p: r.items[i] }])));
        setPreviewState({ busy: false, error: null });
      } catch {
        if (n === request.current) setPreviewState({ busy: false, error: "Não consegui calcular o preço agora. Confira a conexão e mude algum campo para tentar de novo." });
      }
    }, 300);
    return () => clearTimeout(timer);
    // previewKey resume tudo que muda o preço
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [limited, previewKey]);

  const save = () => {
    setError(null);
    start(async () => {
      const r = await saveQuote(buildPayload());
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
        <Field label="Indicado por (parceiro)" className="md:col-span-2" hint={q.partnerId ? "A comissão entra no preço e vira conta a pagar quando o cliente pagar." : "Cerimonialista, arquiteto, decorador..."}>
          <div className="flex gap-2">
            <select value={q.partnerId ?? ""} onChange={(e) => { const p = partners.find((x) => x.id === Number(e.target.value)); setQ({ ...q, partnerId: p?.id ?? null, partnerCommissionPercent: p ? Number(p.commissionPercent) : 0 }); }} className="input">
              <option value="">Ninguém</option>
              {partners.map((p) => <option key={p.id} value={p.id}>{p.name}{p.kind ? ` (${p.kind})` : ""}</option>)}
            </select>
            {q.partnerId && !limited && <div className="w-24 shrink-0">{numInput(q.partnerCommissionPercent, (n) => setQ({ ...q, partnerCommissionPercent: n }), { title: "Comissão (%)", max: 50 })}</div>}
          </div>
        </Field>
      </div>

      {q.items.map((it, idx) => {
        const r = results[idx];
        const derived = views[idx].derived;
        const kindValue = it.calc ? KIND_VALUE[it.calc.kind] : (it.productId ?? "");
        return (
          <div key={it.key} className="card p-6">
            <div className="mb-4 flex items-start justify-between gap-4">
              <h3 className="font-semibold">Item {idx + 1}</h3>
              <button type="button" className="text-sm text-rose-700 hover:underline" onClick={() => setQ({ ...q, items: q.items.filter((i) => i.key !== it.key) })}>Remover item</button>
            </div>
            <div className="grid gap-4 md:grid-cols-12">
              <Field label="Produto (modelo de cálculo)" className="md:col-span-5">
                <select value={kindValue} onChange={(e) => onKindChange(it.key, e.target.value)} className="input">
                  <option value="">Item avulso (sem modelo)</option>
                  <optgroup label="Calculadoras">
                    <option value="LETRA">Letra caixa (calculadora)</option>
                    <option value="INST">Instalação (calculadora)</option>
                  </optgroup>
                  <optgroup label="Locação e serviços">
                    <option value="LOC">Locação de equipamento (diárias)</option>
                    <option value="TERC">Serviço terceirizado (custo do terceiro + margem)</option>
                    <option value="CORTE">Corte a laser para terceiros</option>
                  </optgroup>
                  {Object.entries(PRODUCT_TYPE_LABEL).map(([type, label]) => {
                    const ps = products.filter((p) => p.type === type);
                    return ps.length ? <optgroup key={type} label={label}>{ps.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</optgroup> : null;
                  })}
                </select>
              </Field>
              <Field label="Descrição no orçamento *" className="md:col-span-7">
                <input value={it.description} onChange={(e) => updateItem(it.key, { description: e.target.value, autoDesc: false })} className="input" />
              </Field>
              <Field label="Quantidade" className="md:col-span-2">{numInput(it.quantity, (n) => updateItem(it.key, { quantity: n }))}</Field>
              {it.calc ? (
                <div className="md:col-span-6" />
              ) : (
                <>
                  <Field label="Largura (cm)" className="md:col-span-2">{numInput(it.widthCm, (n) => updateItem(it.key, { widthCm: n }))}</Field>
                  <Field label="Altura (cm)" className="md:col-span-2">{numInput(it.heightCm, (n) => updateItem(it.key, { heightCm: n }))}</Field>
                  <Field label="Metros lineares" className="md:col-span-2" hint="Neon, perímetro da letra">{numInput(it.linearM, (n) => updateItem(it.key, { linearM: n }))}</Field>
                </>
              )}
              <div className="rounded-md bg-indigo-50 p-3 md:col-span-4">
                <div className="text-xs text-indigo-700">Preço unitário · total{limited && previewState.busy ? " · calculando…" : ""}</div>
                <div className="text-lg font-semibold text-indigo-900">{money(r.unitPrice)} · {money(r.totalPrice)}</div>
                {limited ? (!it.calc && <div className="text-xs text-slate-500">Área {number(r.areaM2)} m²</div>) : <div className="text-xs text-slate-500">Custo {money(r.unitCost)} / un{it.calc ? "" : ` · área ${number(r.areaM2)} m²`}</div>}
              </div>
            </div>

            {it.calc?.kind === "LETRA_CAIXA" && derived?.letter && (
              <LetterPanel
                input={it.calc.input}
                onChange={(patch) => updateCalc(it.key, patch)}
                result={derived.letter}
                cfg={calcConfig.letter}
                materials={materials.map((m) => ({ ...matInfo.get(m.id)!, category: m.category, letterParts: m.letterParts }))}
                price={r}
                settings={settings}
                marginPercent={views[idx].it.marginPercent}
                limited={limited}
              />
            )}
            {it.calc?.kind === "INSTALACAO" && derived?.install && (
              <InstallPanel
                input={it.calc.input}
                onChange={(patch) => updateCalc(it.key, patch)}
                result={derived.install}
                cfg={calcConfig.install}
                price={r}
                settings={settings}
                marginPercent={views[idx].it.marginPercent}
                passMarginPercent={views[idx].it.passThroughMarginPercent ?? calcConfig.install.passThroughMarginPercent}
                limited={limited}
              />
            )}

            {it.calc?.kind === "LOCACAO" && <RentalPanel input={it.calc.input} onChange={(patch) => updateCalc(it.key, patch)} price={r} partnerPercent={settings.partnerCommissionPercent} limited={limited} />}
            {it.calc?.kind === "TERCEIRIZADO" && <OutsourcedPanel input={it.calc.input} onChange={(patch) => updateCalc(it.key, patch)} price={r} suppliers={suppliers} marginPercent={it.marginPercent} onMargin={(n) => updateItem(it.key, { marginPercent: n })} limited={limited} />}
            {it.calc?.kind === "CORTE_TERCEIROS" && <CutServicePanel input={it.calc.input} onChange={(patch) => updateCalc(it.key, patch)} price={r} materials={materials} machineMinutes={views[idx].it.machineMinutes} limited={limited} />}

            {!limited && <button type="button" className="mt-4 text-sm text-indigo-700 hover:underline" onClick={() => updateItem(it.key, { open: !it.open })}>
              {it.open ? "▾ Ocultar composição de custo" : "▸ Ver e ajustar composição de custo"}
            </button>}

            {!limited && it.open && (
              <div className="mt-4 space-y-4 border-t border-slate-100 pt-4">
                {it.calc ? (
                  <>
                    <div className="grid gap-4 md:grid-cols-4">
                      <Field label="Margem (%)">{numInput(it.marginPercent, (n) => updateItem(it.key, { marginPercent: n }))}</Field>
                      <div className="text-sm text-slate-500 md:col-span-3 md:self-end md:pb-2">
                        Máquina {number(views[idx].it.machineMinutes)} min · mão de obra {number(views[idx].it.laborMinutes)} min. Para mudar os fatores, use Configurações.
                      </div>
                    </div>
                    <table className="table">
                      <thead><tr><th>Insumo</th><th className="text-right">Consumo</th><th className="text-right">Custo</th></tr></thead>
                      <tbody>
                        {r.materials.map((m, i) => (
                          <tr key={i}>
                            <td>{m.name}</td>
                            <td className="whitespace-nowrap text-right">{number(m.consumption)} {UNIT_LABEL[m.unit] ?? ""}</td>
                            <td className="whitespace-nowrap text-right">{money(m.cost)}</td>
                          </tr>
                        ))}
                        {r.materials.length === 0 && <tr><td colSpan={3} className="text-slate-500">Sem insumos de produção.</td></tr>}
                      </tbody>
                    </table>
                  </>
                ) : (
                <>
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
                </>
                )}
                <dl className="grid gap-2 text-sm sm:grid-cols-3 lg:grid-cols-6">
                  {[["Insumos", r.materialCost], ["Perda", r.wasteCost], ["Máquina", r.machineCost], ["Mão de obra", r.laborCost], ["Extras", r.extraCost], ...(r.passThroughCost ? [["Repasse", r.passThroughCost]] : []), ["Custo unitário", r.unitCost]].map(([k, v]) => (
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
        <div className="space-y-4">
          <Field label="Observações para o cliente">
            <textarea rows={4} value={q.notes} onChange={(e) => setQ({ ...q, notes: e.target.value })} className="input" />
          </Field>
          <Field label="Anotações internas" hint="Não saem na impressão nem no e-mail.">
            <textarea rows={3} value={q.internalNotes} onChange={(e) => setQ({ ...q, internalNotes: e.target.value })} className="input" />
          </Field>
        </div>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between"><span>Subtotal</span><span>{money(totals.subtotal)}</span></div>
          <div className="flex items-center justify-between gap-4">
            <span>Desconto (R$)</span>
            <div className="w-36">{numInput(q.discount, (n) => setQ({ ...q, discount: n }))}</div>
          </div>
          {maxDiscountPercent != null && (
            <div className={`text-xs ${totals.subtotal > 0 && q.discount > (totals.subtotal * maxDiscountPercent) / 100 + 0.005 ? "text-rose-700" : "text-slate-500"}`}>
              Seu perfil pode dar até {number(maxDiscountPercent)}% de desconto ({money((totals.subtotal * maxDiscountPercent) / 100)}).
            </div>
          )}
          <div className="flex justify-between border-t pt-2 text-lg font-semibold"><span>Total</span><span>{money(totals.total)}</span></div>
          {!limited && q.partnerId && <div className="flex justify-between text-slate-500"><span>Comissão do parceiro ({number(q.partnerCommissionPercent)}%)</span><span>{money((totals.total * q.partnerCommissionPercent) / 100)}</span></div>}
          {!limited && (
            <>
              <div className="flex justify-between text-slate-500"><span>Custo estimado</span><span>{money(totals.totalCost)}</span></div>
              <div className="flex justify-between text-slate-500">
                <span>Resultado bruto (antes de impostos e comissão)</span>
                <span className={totals.profit < 0 ? "text-rose-700" : "text-emerald-700"}>{money(totals.profit)}</span>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button type="button" onClick={save} disabled={pending} className="btn-primary">{pending ? "Salvando..." : "Salvar orçamento"}</button>
        <FormError message={error ?? previewState.error ?? undefined} />
      </div>
    </div>
  );
}
