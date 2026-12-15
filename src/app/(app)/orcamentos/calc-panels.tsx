"use client";

import { Field } from "@/components/ui";
import { Help } from "@/components/help";
import { FABRICATION_HELP, INSTALL_HELP, LETTER_HELP } from "@/lib/calc-help";
import type { ItemResult, PricingSettings } from "@/lib/pricing";
import { GuideBox, InstallDiagram, InstallSteps, LetterDiagram, LetterSteps } from "./calc-guide";
import { FABRICATION_LABEL, filterByPart, type Fabrication, type LetterPart, LIGHTING_LABEL, RISK_HINT, RISK_LABEL, SCHEDULE_LABEL, type InstallConfig, type LetterConfig, type Lighting, type Risk, type Schedule } from "@/lib/calc-config";
import { suggestedRisk, type InstallInput, type InstallResult } from "@/lib/install";
import type { LetterInput, LetterResult, MaterialInfo } from "@/lib/letter";
import { money, number, UNIT_LABEL } from "@/lib/format";

const hours = (min: number) => `${(Math.round((min / 60) * 10) / 10).toLocaleString("pt-BR")} h`;

const numInput = (value: number, onChange: (n: number) => void) => (
  <input type="number" step="any" min={0} value={Number.isFinite(value) ? value : 0} onChange={(e) => onChange(Number(e.target.value))} className="input" />
);

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-slate-50 p-2">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="font-medium">{value}</div>
    </div>
  );
}

function LimitedNote() {
  return <p className="text-sm text-slate-500">O preço já vem calculado com os valores definidos pelo gestor. Custos e margens ficam visíveis só para gestores.</p>;
}

function Warnings({ list }: { list: string[] }) {
  if (!list.length) return null;
  return (
    <ul className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
      {list.map((w) => <li key={w}>{w}</li>)}
    </ul>
  );
}

export function LetterPanel({
  input, onChange, result, cfg, materials, price, settings, marginPercent, limited = false,
}: {
  input: LetterInput;
  onChange: (patch: Partial<LetterInput>) => void;
  result: LetterResult;
  cfg: LetterConfig;
  materials: (MaterialInfo & { category: string; letterParts: string[] })[];
  price: ItemResult;
  settings: PricingSettings;
  marginPercent: number;
  limited?: boolean;
}) {
  const unitPrice = price.unitPrice;
  const fabrication: Fabrication = input.fabrication ?? "LASER";
  const printed = fabrication === "IMPRESSAO_3D";
  /** Só os insumos que fazem sentido em cada parte da letra. */
  const optionsFor = (part: LetterPart, value: number | null) => {
    const list = filterByPart(materials, part, value);
    if (part !== "LATERAL") return list;
    // na lateral: filamento (kg) só na impressão 3D, fita/chapa só no laser
    const byFab = list.filter((m) => (printed ? m.unit === "KG" : m.unit !== "KG") || m.id === value);
    return byFab.some((m) => m.id !== value) ? byFab : list;
  };
  const matSelect = (part: LetterPart, value: number | null, set: (id: number | null) => void) => (
    <select value={value ?? ""} onChange={(e) => set(e.target.value ? Number(e.target.value) : null)} className="input">
      <option value="">Nenhum</option>
      {optionsFor(part, value).map((m) => <option key={m.id} value={m.id}>{limited ? m.name : `${m.name} (${money(m.unitCost)}/${UNIT_LABEL[m.unit]})`}</option>)}
    </select>
  );
  const setFabrication = (f: Fabrication) =>
    onChange({ fabrication: f, sideMaterialId: f === "IMPRESSAO_3D" ? cfg.materials.petg : cfg.materials.side });
  const perLetter = result.letters ? unitPrice / result.letters : 0;
  const perCm = result.letters && input.heightCm ? perLetter / input.heightCm : 0;
  const warnings = [...result.warnings];
  if (perCm > 0 && cfg.refPricePerCmMax > 0 && perCm > cfg.refPricePerCmMax)
    warnings.push(`Preço por cm (${money(perCm)}) acima da referência do mercado (até ${money(cfg.refPricePerCmMax)}).`);
  if (perCm > 0 && cfg.refPricePerCmMin > 0 && perCm < cfg.refPricePerCmMin)
    warnings.push(`Preço por cm (${money(perCm)}) abaixo da referência do mercado (a partir de ${money(cfg.refPricePerCmMin)}).`);

  return (
    <div className="mt-4 space-y-4 rounded-lg border border-indigo-100 bg-indigo-50/40 p-4">
      <div className="grid gap-4 md:grid-cols-12">
        <Field label="Texto das letras" help={LETTER_HELP.text} className="md:col-span-5" hint="Espaços não contam">
          <input value={input.text} onChange={(e) => onChange({ text: e.target.value })} placeholder="Ex.: FORÇA TOTAL" className="input" />
        </Field>
        <Field label="Nº de letras (opcional)" help={LETTER_HELP.letterCount} className="md:col-span-2" hint="Substitui a contagem">
          {numInput(input.letterCount, (letterCount) => onChange({ letterCount }))}
        </Field>
        <Field label="Altura da letra (cm)" help={LETTER_HELP.heightCm} className="md:col-span-2">{numInput(input.heightCm, (heightCm) => onChange({ heightCm }))}</Field>
        <Field label="Profundidade (cm)" help={LETTER_HELP.depthCm} className="md:col-span-3">{numInput(input.depthCm, (depthCm) => onChange({ depthCm }))}</Field>
        <Field label="Fabricação" help={FABRICATION_HELP} className="md:col-span-4">
          <select value={fabrication} onChange={(e) => setFabrication(e.target.value as Fabrication)} className="input">
            {(Object.keys(FABRICATION_LABEL) as Fabrication[]).map((f) => <option key={f} value={f}>{FABRICATION_LABEL[f]}</option>)}
          </select>
        </Field>
        <Field label="Fonte" help={LETTER_HELP.fontIndex} className="md:col-span-4">
          <select value={input.fontIndex} onChange={(e) => onChange({ fontIndex: Number(e.target.value) })} className="input">
            {cfg.fonts.map((f, i) => <option key={i} value={i}>{f.name}</option>)}
          </select>
        </Field>
        <Field label="Iluminação" help={LETTER_HELP.lighting} className="md:col-span-4">
          <select value={input.lighting} onChange={(e) => onChange({ lighting: e.target.value as Lighting })} className="input">
            {(Object.keys(LIGHTING_LABEL) as Lighting[]).map((l) => <option key={l} value={l}>{LIGHTING_LABEL[l]}</option>)}
          </select>
        </Field>
        <Field label="Frente" help={LETTER_HELP.front} className="md:col-span-3">{matSelect("FRENTE", input.frontMaterialId, (frontMaterialId) => onChange({ frontMaterialId }))}</Field>
        <Field label="Fundo" help={LETTER_HELP.back} className="md:col-span-3">{matSelect("FUNDO", input.backMaterialId, (backMaterialId) => onChange({ backMaterialId }))}</Field>
        <Field label="Lateral" help={LETTER_HELP.side} className="md:col-span-3">{matSelect("LATERAL", input.sideMaterialId, (sideMaterialId) => onChange({ sideMaterialId }))}</Field>
        <label className="flex items-center gap-2 self-end pb-2 text-sm md:col-span-3">
          <input type="checkbox" checked={input.paintSide} onChange={(e) => onChange({ paintSide: e.target.checked })} /> Pintar a lateral
          <Help title="Pintar a lateral">{LETTER_HELP.paintSide}</Help>
        </label>
      </div>
      <div className="grid gap-2 text-sm sm:grid-cols-4 lg:grid-cols-8">
        <Stat label="Letras" value={String(result.letters)} />
        <Stat label="Largura média" value={`${number(result.widthCm)} cm`} />
        <Stat label="Área de frente" value={`${number(result.frontAreaM2)} m²`} />
        <Stat label="Contorno total" value={`${number(result.perimeterM)} m`} />
        <Stat label="Módulos LED" value={String(result.ledModules)} />
        <Stat label="Consumo" value={`${Math.round(result.watts)} W`} />
        {result.printKg > 0 && <Stat label="Filamento" value={`${number(result.printKg)} kg`} />}
        {result.printKg > 0 && <Stat label="Impressora" value={limited ? hours(result.printMinutes) : `${hours(result.printMinutes)} · ${money(result.printCost)}`} />}
        <Stat label="Por letra" value={money(perLetter)} />
        <Stat label="Por cm de altura" value={money(perCm)} />
      </div>
      <Warnings list={warnings} />
      <GuideBox
        diagram={<LetterDiagram input={input} result={result} cfg={cfg} />}
        steps={limited ? <LimitedNote /> : <LetterSteps input={input} result={result} cfg={cfg} price={price} settings={settings} marginPercent={marginPercent} />}
      />
    </div>
  );
}

export function InstallPanel({
  input, onChange, result, cfg, price, settings, marginPercent, passMarginPercent, limited = false,
}: {
  input: InstallInput;
  onChange: (patch: Partial<InstallInput>) => void;
  result: InstallResult;
  cfg: InstallConfig;
  price: ItemResult;
  settings: PricingSettings;
  marginPercent: number;
  passMarginPercent: number;
  limited?: boolean;
}) {
  return (
    <div className="mt-4 space-y-4 rounded-lg border border-amber-100 bg-amber-50/40 p-4">
      <div className="grid gap-4 md:grid-cols-12">
        <Field label="Distância da oficina (km, ida)" help={INSTALL_HELP.distanceKm} className="md:col-span-3">{numInput(input.distanceKm, (distanceKm) => onChange({ distanceKm }))}</Field>
        <Field label="Altura de trabalho (m)" help={INSTALL_HELP.heightM} className="md:col-span-3" hint={`Multiplicador ${number(result.heightMultiplier)}×`}>
          {numInput(input.heightM, (heightM) => onChange({ heightM, risk: suggestedRisk(heightM) }))}
        </Field>
        <Field label="Posição" help={INSTALL_HELP.positionIndex} className="md:col-span-3">
          <select value={input.positionIndex} onChange={(e) => onChange({ positionIndex: Number(e.target.value) })} className="input">
            {cfg.positions.map((p, i) => <option key={i} value={i}>{p.name}</option>)}
          </select>
        </Field>
        <Field label="Superfície" help={INSTALL_HELP.surfaceIndex} className="md:col-span-3">
          <select value={input.surfaceIndex} onChange={(e) => onChange({ surfaceIndex: Number(e.target.value) })} className="input">
            {cfg.surfaces.map((s, i) => <option key={i} value={i}>{s.name}</option>)}
          </select>
        </Field>
        <Field label="Peças a instalar" help={INSTALL_HELP.pieces} className="md:col-span-2">{numInput(input.pieces, (pieces) => onChange({ pieces }))}</Field>
        <Field label="Área (m²)" help={INSTALL_HELP.areaM2} className="md:col-span-2">{numInput(input.areaM2, (areaM2) => onChange({ areaM2 }))}</Field>
        <Field label="Grau de risco" help={INSTALL_HELP.risk} className="md:col-span-3" hint={RISK_HINT[input.risk]}>
          <select value={input.risk} onChange={(e) => onChange({ risk: e.target.value as Risk })} className="input">
            {(Object.keys(RISK_LABEL) as Risk[]).map((r) => <option key={r} value={r}>{RISK_LABEL[r]}</option>)}
          </select>
        </Field>
        <Field label="Horário" help={INSTALL_HELP.schedule} className="md:col-span-3">
          <select value={input.schedule} onChange={(e) => onChange({ schedule: e.target.value as Schedule })} className="input">
            {(Object.keys(SCHEDULE_LABEL) as Schedule[]).map((s) => <option key={s} value={s}>{SCHEDULE_LABEL[s]}</option>)}
          </select>
        </Field>
        <Field label="Equipe (pessoas)" help={INSTALL_HELP.team} className="md:col-span-2">{numInput(input.team, (team) => onChange({ team }))}</Field>
        <Field label="Equipamento" help={INSTALL_HELP.equipmentIndex} className="md:col-span-4">
          <select value={input.equipmentIndex} onChange={(e) => onChange({ equipmentIndex: Number(e.target.value) })} className="input">
            {cfg.equipment.map((q, i) => <option key={i} value={i}>{q.name}{q.dailyRate ? ` (${money(q.dailyRate)}/dia)` : ""}</option>)}
          </select>
        </Field>
        <Field label="Diárias" help={INSTALL_HELP.equipmentDays} className="md:col-span-2">{numInput(input.equipmentDays, (equipmentDays) => onChange({ equipmentDays }))}</Field>
        <Field label="Puxar elétrica (m)" help={INSTALL_HELP.electricalM} className="md:col-span-3">{numInput(input.electricalM, (electricalM) => onChange({ electricalM }))}</Field>
        <Field label="Taxas: ART, licença (R$)" help={INSTALL_HELP.fees} className="md:col-span-3">{numInput(input.fees, (fees) => onChange({ fees }))}</Field>
      </div>
      <div className="grid gap-2 text-sm sm:grid-cols-4 lg:grid-cols-8">
        <Stat label="Tempo base" value={hours(result.baseMinutes)} />
        <Stat label="Horas da equipe" value={hours(result.workMinutes)} />
        <Stat label="Viagem" value={hours(result.travelMinutes)} />
        {!limited && (
          <>
            <Stat label="Veículo" value={money(result.travelCost)} />
            <Stat label="Fixação + elétrica" value={money(result.fixingCost + result.electricalCost)} />
            <Stat label="EPI e seguro" value={money(result.epiCost)} />
            <Stat label="Equipamento" value={money(result.equipmentCost)} />
            <Stat label="Repasse total" value={money(result.passThroughCost)} />
          </>
        )}
      </div>
      {!limited && <p className="text-xs text-slate-500">Equipamento e taxas entram com margem de repasse de {number(cfg.passThroughMarginPercent)}%; o resto com a margem do item.</p>}
      <Warnings list={result.warnings} />
      <GuideBox
        diagram={<InstallDiagram input={input} result={result} cfg={cfg} />}
        steps={limited ? <LimitedNote /> : <InstallSteps input={input} result={result} cfg={cfg} price={price} settings={settings} marginPercent={marginPercent} passMarginPercent={passMarginPercent} />}
      />
    </div>
  );
}
