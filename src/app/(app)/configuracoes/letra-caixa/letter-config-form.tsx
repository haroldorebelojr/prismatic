"use client";

import { useState, useTransition } from "react";
import { cellNum, cellText, Num, RowsEditor } from "@/components/config-fields";
import { FormError } from "@/components/ui";
import { AUX_CATEGORIES, filterByCategory, LIGHTING_LABEL, type LetterConfig, type Lighting } from "@/lib/calc-config";
import { money, UNIT_LABEL } from "@/lib/format";
import { saveLetterConfig } from "../calc-actions";
import { Help } from "@/components/help";
import { LETTER_CONFIG_HELP } from "@/lib/calc-help";

type Mat = { id: number; name: string; unit: string; unitCost: string; category: string };

type Role = { key: keyof LetterConfig["materials"]; label: string; hint: string; cats: (c: LetterConfig) => readonly string[]; units?: string[] };
const MATERIAL_ROLES: Role[] = [
  { key: "front", label: "Frente padrão", hint: "Ex.: acrílico leitoso 3 mm", cats: (c) => c.categories.face, units: ["M2", "KG"] },
  { key: "back", label: "Fundo padrão", hint: "Ex.: ACM 3 mm", cats: (c) => c.categories.face, units: ["M2", "KG"] },
  { key: "side", label: "Lateral padrão (laser)", hint: "Fita (m) ou chapa (m²)", cats: (c) => c.categories.side, units: ["M2", "M"] },
  { key: "petg", label: "Lateral padrão (impressão 3D)", hint: "Filamento em kg", cats: () => AUX_CATEGORIES.petg, units: ["KG"] },
  { key: "led", label: "Módulo de LED", hint: "Unidade", cats: () => AUX_CATEGORIES.led },
  { key: "cable", label: "Cabo", hint: "Metro", cats: () => AUX_CATEGORIES.cable },
  { key: "glue", label: "Cola", hint: "Litro", cats: () => AUX_CATEGORIES.glue },
  { key: "paint", label: "Tinta da lateral", hint: "Litro", cats: () => AUX_CATEGORIES.paint },
];

const splitCats = (t: string) => t.split(",").map((x) => x.trim()).filter(Boolean);

export function LetterConfigForm({ initial, materials }: { initial: LetterConfig; materials: Mat[] }) {
  const [c, setC] = useState(initial);
  const [msg, setMsg] = useState<{ ok?: boolean; error?: string } | null>(null);
  const [pending, start] = useTransition();
  const set = (patch: Partial<LetterConfig>) => setC({ ...c, ...patch });

  const allCategories = [...new Set(materials.map((m) => m.category))].sort();
  const matSelect = (value: number | null, onChange: (id: number | null) => void, cats: readonly string[], units?: string[]) => {
    const byUnit = units ? materials.filter((m) => units.includes(m.unit) || m.id === value) : materials;
    const list = filterByCategory(byUnit, cats, value);
    return (
      <select value={value ?? ""} onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)} className="input">
        <option value="">Nenhum</option>
        {list.map((m) => <option key={m.id} value={m.id}>{m.name} ({money(m.unitCost)}/{UNIT_LABEL[m.unit]})</option>)}
      </select>
    );
  };
  const [catText, setCatText] = useState({ face: c.categories.face.join(", "), side: c.categories.side.join(", ") });

  return (
    <div className="space-y-6">
      <section className="card p-6">
        <h2 className="mb-1 font-semibold">Fontes (tipos de letra)<Help title="Fontes (tipos de letra)">{LETTER_CONFIG_HELP.fonts}</Help></h2>
        <p className="mb-4 text-sm text-slate-500">
          Largura = altura × fator de largura. Perímetro = altura × fator de perímetro. Preenchimento = quanto da caixa da letra é material (um “I” ocupa pouco, um “M” muito).
        </p>
        <RowsEditor
          rows={c.fonts}
          onChange={(fonts) => set({ fonts })}
          newRow={() => ({ name: "Nova fonte", widthFactor: 0.75, perimeterFactor: 3.2, fillFactor: 0.55 })}
          addLabel="+ Fonte"
          columns={[
            { label: "Nome", render: (r, s) => cellText(r.name, (name) => s({ name })) },
            { label: "Fator de largura", render: (r, s) => cellNum(r.widthFactor, (widthFactor) => s({ widthFactor })) },
            { label: "Fator de perímetro", render: (r, s) => cellNum(r.perimeterFactor, (perimeterFactor) => s({ perimeterFactor })) },
            { label: "Preenchimento (0 a 1)", render: (r, s) => cellNum(r.fillFactor, (fillFactor) => s({ fillFactor })) },
          ]}
        />
      </section>

      <section className="card grid gap-4 p-6 md:grid-cols-4">
        <h2 className="font-semibold md:col-span-4">Chapa e iluminação<Help title="Chapa e iluminação">{LETTER_CONFIG_HELP.ledModulesPerM2}</Help></h2>
        <Num label="Aproveitamento da chapa (0 a 1)" help={LETTER_CONFIG_HELP.sheetYield} value={c.sheetYield} onChange={(sheetYield) => set({ sheetYield })} hint="0,70 = 30% vira sobra ao recortar letras" />
        <Num label="Watts por módulo de LED" help={LETTER_CONFIG_HELP.ledWattsPerModule} value={c.ledWattsPerModule} onChange={(ledWattsPerModule) => set({ ledWattsPerModule })} />
        <Num label="Folga da fonte" help={LETTER_CONFIG_HELP.powerMargin} value={c.powerMargin} onChange={(powerMargin) => set({ powerMargin })} hint="1,25 = fonte 25% acima do consumo" />
        <div />
        {(Object.keys(LIGHTING_LABEL) as Lighting[]).map((l) => (
          <Num key={l} label={`Módulos por m² — ${LIGHTING_LABEL[l]}`} value={c.ledModulesPerM2[l]} onChange={(v) => set({ ledModulesPerM2: { ...c.ledModulesPerM2, [l]: v } })} />
        ))}
      </section>

      <section className="card grid gap-4 p-6 md:grid-cols-4">
        <h2 className="font-semibold md:col-span-4">Tempos e consumos<Help title="Tempos e consumos">{LETTER_CONFIG_HELP.times}</Help></h2>
        <Num label="Corte a laser" suffix="min/m" value={c.cutMinutesPerM} onChange={(cutMinutesPerM) => set({ cutMinutesPerM })} hint="Por metro de contorno, frente e fundo" />
        <Num label="Montagem da lateral" suffix="min/m" value={c.assemblyMinutesPerM} onChange={(assemblyMinutesPerM) => set({ assemblyMinutesPerM })} />
        <Num label="LED e fiação" suffix="min/letra" value={c.ledMinutesPerLetter} onChange={(ledMinutesPerLetter) => set({ ledMinutesPerLetter })} />
        <Num label="Pintura" suffix="min/m²" value={c.paintMinutesPerM2} onChange={(paintMinutesPerM2) => set({ paintMinutesPerM2 })} />
        <Num label="Teste e embalagem" suffix="min/trabalho" value={c.testMinutesPerJob} onChange={(testMinutesPerJob) => set({ testMinutesPerJob })} />
        <Num label="Tinta" help={LETTER_CONFIG_HELP.consumption} suffix="L/m²" value={c.paintLitersPerM2} onChange={(paintLitersPerM2) => set({ paintLitersPerM2 })} />
        <Num label="Cola" suffix="L/m² de frente" value={c.glueLitersPerM2} onChange={(glueLitersPerM2) => set({ glueLitersPerM2 })} />
        <Num label="Cabo" suffix="m/letra" value={c.cableMetersPerLetter} onChange={(cableMetersPerLetter) => set({ cableMetersPerLetter })} />
      </section>

      <section className="card grid gap-4 p-6 md:grid-cols-4">
        <h2 className="font-semibold md:col-span-4">Preço de referência do mercado<Help title="Preço de referência do mercado">{LETTER_CONFIG_HELP.refPrice}</Help></h2>
        <Num label="Mínimo por cm de altura por letra (R$)" value={c.refPricePerCmMin} onChange={(refPricePerCmMin) => set({ refPricePerCmMin })} />
        <Num label="Máximo por cm de altura por letra (R$)" value={c.refPricePerCmMax} onChange={(refPricePerCmMax) => set({ refPricePerCmMax })} />
        <p className="text-sm text-slate-500 md:col-span-2">Com a faixa preenchida, o orçamento avisa quando o preço calculado sair dela. Deixe 0 para não avisar.</p>
      </section>

      <section className="card grid gap-4 p-6 md:grid-cols-2">
        <h2 className="font-semibold md:col-span-2">Insumos usados pela calculadora<Help title="Insumos usados pela calculadora">{LETTER_CONFIG_HELP.materials}</Help></h2>
        {MATERIAL_ROLES.map((r) => (
          <label key={r.key} className="block">
            <span className="label">{r.label}</span>
            {matSelect(c.materials[r.key], (id) => set({ materials: { ...c.materials, [r.key]: id } }), r.cats(c), r.units)}
            <span className="mt-1 block text-xs text-slate-400">{r.hint}</span>
          </label>
        ))}
      </section>

      <section className="card grid gap-4 p-6 md:grid-cols-4">
        <h2 className="font-semibold md:col-span-4">Impressão 3D (PETG)<Help title="Impressão 3D (PETG)">{LETTER_CONFIG_HELP.print}</Help></h2>
        <Num label="Espessura da parede" suffix="mm" value={c.print.wallMm} onChange={(wallMm) => set({ print: { ...c.print, wallMm } })} help={LETTER_CONFIG_HELP.wallMm} />
        <Num label="Densidade do filamento" suffix="g/cm³" value={c.print.density} onChange={(density) => set({ print: { ...c.print, density } })} hint="PETG ≈ 1,27 · PLA ≈ 1,24" />
        <Num label="Velocidade da impressora" suffix="g/h" value={c.print.gramsPerHour} onChange={(gramsPerHour) => set({ print: { ...c.print, gramsPerHour } })} help={LETTER_CONFIG_HELP.gramsPerHour} />
        <Num label="Custo da hora de impressora" suffix="R$/h" value={c.print.printerHourCost} onChange={(printerHourCost) => set({ print: { ...c.print, printerHourCost } })} help={LETTER_CONFIG_HELP.printerHourCost} />
        <Num label="Perda de filamento" suffix="%" value={c.print.wastePercent} onChange={(wastePercent) => set({ print: { ...c.print, wastePercent } })} hint="Purga, suporte, peça com falha" />
        <Num label="Montagem com lateral impressa" suffix="min/m" value={c.print.assemblyMinutesPerM} onChange={(assemblyMinutesPerM) => set({ print: { ...c.print, assemblyMinutesPerM } })} hint="Sem dobrar fita: colar frente e fundo" />
      </section>

      <section className="card grid gap-4 p-6 md:grid-cols-2">
        <h2 className="font-semibold md:col-span-2">Quais insumos aparecem em cada campo<Help title="Quais insumos aparecem em cada campo">{LETTER_CONFIG_HELP.categories}</Help></h2>
        <label className="block">
          <span className="label">Categorias para frente e fundo</span>
          <input className="input" value={catText.face} onChange={(e) => { setCatText({ ...catText, face: e.target.value }); set({ categories: { ...c.categories, face: splitCats(e.target.value) } }); }} />
        </label>
        <label className="block">
          <span className="label">Categorias para a lateral</span>
          <input className="input" value={catText.side} onChange={(e) => { setCatText({ ...catText, side: e.target.value }); set({ categories: { ...c.categories, side: splitCats(e.target.value) } }); }} />
        </label>
        <p className="text-xs text-slate-500 md:col-span-2">Separe por vírgula. Categorias cadastradas: {allCategories.join(", ")}. LED, fonte, cabo, cola e tinta já mostram só a própria categoria.</p>
      </section>

      <section className="card p-6">
        <h2 className="mb-1 font-semibold">Fontes de alimentação<Help title="Fontes de alimentação">{LETTER_CONFIG_HELP.powerSupplies}</Help></h2>
        <p className="mb-4 text-sm text-slate-500">O sistema escolhe a menor que cobre o consumo; se nenhuma bastar, usa várias da maior.</p>
        <RowsEditor
          rows={c.powerSupplies}
          onChange={(powerSupplies) => set({ powerSupplies })}
          newRow={() => ({ materialId: null, watts: 60 })}
          addLabel="+ Fonte de alimentação"
          columns={[
            { label: "Insumo", render: (r, s) => matSelect(r.materialId, (materialId) => s({ materialId }), AUX_CATEGORIES.supply) },
            { label: "Potência (W)", render: (r, s) => cellNum(r.watts, (watts) => s({ watts })) },
          ]}
        />
      </section>

      <div className="flex items-center gap-3">
        <button className="btn-primary" disabled={pending} onClick={() => start(async () => setMsg(await saveLetterConfig(c)))}>
          {pending ? "Salvando..." : "Salvar letra caixa"}
        </button>
        {msg?.ok && <span className="text-sm text-emerald-700">Configurações salvas.</span>}
        <FormError message={msg?.error} />
      </div>
    </div>
  );
}
