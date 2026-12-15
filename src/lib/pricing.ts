/**
 * Motor de cálculo de orçamentos. Funções puras, sem banco, para serem
 * usadas tanto na tela (prévia ao vivo) quanto no servidor (valor gravado).
 *
 * Custo unitário = insumos × (1 + perda%) + horas de máquina × custo/h
 *                + horas de mão de obra × custo/h + custos extras
 * Preço unitário = custo ÷ (1 − (margem% + impostos% + comissão%) / 100)
 *                + repasse ÷ (1 − (margem de repasse% + impostos% + comissão%) / 100)
 * (mark-up divisor: a margem, os impostos e a comissão saem do preço final)
 */

export type Basis = "AREA" | "LINEAR" | "UNIT";

export const BASIS_LABEL: Record<Basis, string> = {
  AREA: "por m² da peça",
  LINEAR: "por metro linear",
  UNIT: "por unidade",
};

export type PricingSettings = {
  machineHourCost: number;
  laborHourCost: number;
  wastePercent: number;
  taxPercent: number;
  commissionPercent: number;
  /** comissão do parceiro que indicou este orçamento (entra no preço como a comissão de venda) */
  partnerCommissionPercent?: number;
};

export type MaterialLineInput = {
  materialId: number;
  name: string;
  unit: string;
  unitCost: number;
  basis: Basis;
  factor: number;
};

export type ItemInput = {
  quantity: number;
  widthCm: number;
  heightCm: number;
  linearM: number;
  machineMinutes: number;
  laborMinutes: number;
  extraCost: number;
  marginPercent: number;
  materials: MaterialLineInput[];
  /** Aluguel de equipamento e taxas: repassados com margem menor. */
  passThroughCost?: number;
  passThroughMarginPercent?: number;
  /** Preço de tabela (ex.: diária de locação). Quando > 0, é o preço; só a comissão do parceiro é somada. */
  fixedUnitPrice?: number;
};

export type MaterialLineResult = MaterialLineInput & {
  consumption: number;
  cost: number;
};

export type ItemResult = {
  areaM2: number;
  materials: MaterialLineResult[];
  materialCost: number;
  wasteCost: number;
  machineCost: number;
  laborCost: number;
  extraCost: number;
  passThroughCost: number;
  unitCost: number;
  unitPrice: number;
  totalCost: number;
  totalPrice: number;
  /** Soma de margem, impostos e comissão aplicada no divisor. */
  deductionsPercent: number;
};

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const round4 = (n: number) => Math.round((n + Number.EPSILON) * 10000) / 10000;
const safe = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

/** Área da peça em m², a partir de largura e altura em centímetros. */
export function areaM2(widthCm: number, heightCm: number) {
  return round4((safe(widthCm) * safe(heightCm)) / 10000);
}

export function consumptionFor(
  basis: Basis,
  factor: number,
  dims: { areaM2: number; linearM: number },
) {
  const f = safe(factor);
  switch (basis) {
    case "AREA":
      return round4(dims.areaM2 * f);
    case "LINEAR":
      return round4(safe(dims.linearM) * f);
    case "UNIT":
      return round4(f);
  }
}

/** Limite para o divisor não chegar a zero (margem+impostos ≥ 100%). */
const MAX_DEDUCTIONS = 95;

export function priceItem(item: ItemInput, settings: PricingSettings): ItemResult {
  const area = areaM2(item.widthCm, item.heightCm);
  const materials = item.materials.map((m) => {
    const consumption = consumptionFor(m.basis, m.factor, { areaM2: area, linearM: item.linearM });
    return { ...m, consumption, cost: round4(consumption * safe(m.unitCost)) };
  });
  const materialCost = materials.reduce((s, m) => s + m.cost, 0);
  const wasteCost = materialCost * (safe(settings.wastePercent) / 100);
  const machineCost = (safe(item.machineMinutes) / 60) * safe(settings.machineHourCost);
  const laborCost = (safe(item.laborMinutes) / 60) * safe(settings.laborHourCost);
  const extraCost = safe(item.extraCost);
  const passThroughCost = safe(item.passThroughCost ?? 0);
  const ownCost = materialCost + wasteCost + machineCost + laborCost + extraCost;
  const unitCost = ownCost + passThroughCost;

  const deductionsPercent = Math.min(
    safe(item.marginPercent) + safe(settings.taxPercent) + safe(settings.commissionPercent) + safe(settings.partnerCommissionPercent ?? 0),
    MAX_DEDUCTIONS,
  );
  const passDeductions = Math.min(
    safe(item.passThroughMarginPercent ?? 0) + safe(settings.taxPercent) + safe(settings.commissionPercent) + safe(settings.partnerCommissionPercent ?? 0),
    MAX_DEDUCTIONS,
  );
  const fixed = safe(item.fixedUnitPrice ?? 0);
  const unitPrice = fixed
    ? round2(fixed / (1 - Math.min(safe(settings.partnerCommissionPercent ?? 0), MAX_DEDUCTIONS) / 100))
    : round2(ownCost / (1 - deductionsPercent / 100) + passThroughCost / (1 - passDeductions / 100));
  const quantity = safe(item.quantity);

  return {
    areaM2: area,
    materials,
    materialCost: round2(materialCost),
    wasteCost: round2(wasteCost),
    machineCost: round2(machineCost),
    laborCost: round2(laborCost),
    extraCost: round2(extraCost),
    passThroughCost: round2(passThroughCost),
    unitCost: round2(unitCost),
    unitPrice,
    totalCost: round2(unitCost * quantity),
    totalPrice: round2(unitPrice * quantity),
    deductionsPercent,
  };
}

/** Tempos de um modelo de produto aplicados às medidas da peça. */
export function minutesFromProduct(
  p: { fixed: number; perM2: number; perM: number },
  dims: { areaM2: number; linearM: number },
) {
  return round2(safe(p.fixed) + safe(p.perM2) * dims.areaM2 + safe(p.perM) * safe(dims.linearM));
}

export function quoteTotals(items: { totalPrice: number; totalCost: number }[], discount: number) {
  const subtotal = round2(items.reduce((s, i) => s + i.totalPrice, 0));
  const totalCost = round2(items.reduce((s, i) => s + i.totalCost, 0));
  const d = Math.min(safe(discount), subtotal);
  const total = round2(subtotal - d);
  const profit = round2(total - totalCost);
  return { subtotal, discount: round2(d), total, totalCost, profit };
}
