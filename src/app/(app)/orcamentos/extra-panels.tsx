"use client";

import { Field } from "@/components/ui";
import type { ItemResult } from "@/lib/pricing";
import type { CutServiceInput, OutsourcedInput, RentalInput } from "@/lib/item-calc";
import { money, number } from "@/lib/format";

const num = (value: number, onChange: (n: number) => void) => (
  <input type="number" step="any" min={0} value={Number.isFinite(value) ? value : 0} onChange={(e) => onChange(Number(e.target.value))} className="input" />
);

function Box({ title, children, hint }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="mt-4 rounded-lg border border-indigo-100 bg-indigo-50/40 p-4">
      <div className="font-medium text-indigo-900">{title}</div>
      <p className="mb-3 text-sm text-slate-600">{hint}</p>
      {children}
    </div>
  );
}

function PriceLine({ price, label, limited }: { price: ItemResult; label?: string; limited?: boolean }) {
  const profit = price.unitPrice - price.unitCost;
  if (limited) return <div className="mt-3 rounded-md bg-white px-3 py-2 text-sm">{label ?? "Preço"}: <b>{money(price.unitPrice)}</b></div>;
  return (
    <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 rounded-md bg-white px-3 py-2 text-sm">
      <span>Custo: <b>{money(price.unitCost)}</b></span>
      <span>{label ?? "Preço"}: <b>{money(price.unitPrice)}</b></span>
      <span className={profit < 0 ? "text-red-700" : "text-emerald-700"}>Sobra por unidade: <b>{money(profit)}</b></span>
    </div>
  );
}

export function RentalPanel({ input, onChange, price, partnerPercent , limited }: {
  input: RentalInput;
  onChange: (p: Partial<RentalInput>) => void;
  price: ItemResult;
  partnerPercent: number;
  limited?: boolean;
}) {
  return (
    <Box title="Locação de equipamento" hint="Você define a diária cobrada do cliente. Se o equipamento é alugado de outra empresa, informe o custo para ver a sobra. A comissão do parceiro é somada ao preço.">
      <div className="grid gap-3 md:grid-cols-4">
        <Field label="Equipamento" className="md:col-span-4">
          <input value={input.equipment} onChange={(e) => onChange({ equipment: e.target.value })} className="input" placeholder="Ex.: letreiro neon “Love” 1,2 m, painel de LED, totem iluminado" />
        </Field>
        <Field label="Diárias">{num(input.days, (n) => onChange({ days: n }))}</Field>
        <Field label="Diária cobrada (R$)">{num(input.dailyPrice, (n) => onChange({ dailyPrice: n }))}</Field>
        <Field label="Montagem e frete cobrados (R$)">{num(input.setupPrice, (n) => onChange({ setupPrice: n }))}</Field>
        <Field label="Caução (R$)" hint="Só informativo: volta no retorno">{num(input.deposit, (n) => onChange({ deposit: n }))}</Field>
        <Field label="Custo por diária (R$)" hint="Se aluga de terceiro; 0 se é seu">{num(input.dailyCost, (n) => onChange({ dailyCost: n }))}</Field>
        <Field label="Custo de montagem e frete (R$)">{num(input.setupCost, (n) => onChange({ setupCost: n }))}</Field>
      </div>
      {partnerPercent > 0 && <p className="mt-2 text-xs text-slate-500">Inclui {number(partnerPercent)}% de comissão do parceiro sobre o preço.</p>}
      <PriceLine price={price} limited={limited} />
    </Box>
  );
}

export function OutsourcedPanel({ input, onChange, price, suppliers, marginPercent, onMargin , limited }: {
  input: OutsourcedInput;
  onChange: (p: Partial<OutsourcedInput>) => void;
  price: ItemResult;
  suppliers: { id: number; name: string }[];
  marginPercent: number;
  onMargin: (n: number) => void;
  limited?: boolean;
}) {
  return (
    <Box title="Serviço terceirizado" hint="Montagem, pintura, solda, corte em outra empresa... Informe quanto o terceiro cobra: o preço soma sua margem, impostos e comissões. Ao aprovar, vira conta a pagar ao fornecedor.">
      <div className="grid gap-3 md:grid-cols-4">
        <Field label="Serviço" className="md:col-span-2">
          <input value={input.service} onChange={(e) => onChange({ service: e.target.value })} className="input" placeholder="Ex.: montagem da estrutura metálica" />
        </Field>
        <Field label="Fornecedor (terceiro)" className="md:col-span-2">
          <select value={input.supplierId ?? ""} onChange={(e) => onChange({ supplierId: e.target.value ? Number(e.target.value) : null })} className="input">
            <option value="">Ainda não definido</option>
            {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
        <Field label="Custo do terceiro por unidade (R$)" className="md:col-span-2">{num(input.cost, (n) => onChange({ cost: n }))}</Field>
        {!limited && <Field label="Sua margem (%)" className="md:col-span-2">{num(marginPercent, onMargin)}</Field>}
      </div>
      <PriceLine price={price} limited={limited} />
    </Box>
  );
}

export function CutServicePanel({ input, onChange, price, materials, machineMinutes , limited }: {
  input: CutServiceInput;
  onChange: (p: Partial<CutServiceInput>) => void;
  price: ItemResult;
  materials: { id: number; name: string; unit: string; category: string }[];
  machineMinutes: number;
  limited?: boolean;
}) {
  const sheets = materials.filter((m) => m.unit === "M2");
  return (
    <Box title="Corte a laser para terceiros" hint="Cobra o tempo de máquina (metros de corte × minutos por metro de Configurações + preparação). Se a chapa for sua, escolha o insumo e a área usada.">
      <div className="grid gap-3 md:grid-cols-4">
        <Field label="Metros de corte">{num(input.cutMeters, (n) => onChange({ cutMeters: n }))}</Field>
        <Field label="Preparação (min)" hint="Ajuste, arquivo, foco">{num(input.setupMinutes, (n) => onChange({ setupMinutes: n }))}</Field>
        <Field label="Material" className="md:col-span-2">
          <select value={input.ownMaterialId ?? ""} onChange={(e) => onChange({ ownMaterialId: e.target.value ? Number(e.target.value) : null })} className="input">
            <option value="">Do cliente (só o corte)</option>
            {sheets.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </Field>
        {input.ownMaterialId && (
          <>
            <Field label="Largura usada (cm)">{num(input.widthCm, (n) => onChange({ widthCm: n }))}</Field>
            <Field label="Altura usada (cm)">{num(input.heightCm, (n) => onChange({ heightCm: n }))}</Field>
          </>
        )}
      </div>
      <p className="mt-2 text-sm text-slate-600">Tempo de máquina: <b>{number(machineMinutes)} min</b></p>
      <PriceLine price={price} limited={limited} />
    </Box>
  );
}
