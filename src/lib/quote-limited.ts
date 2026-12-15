/**
 * Orçamento feito pelo Operador: o navegador dele não recebe nem decide custos.
 * Aqui (funções puras) o servidor remonta insumos, tempos e margem de cada item
 * e tira do resultado tudo que é custo antes de devolver a prévia.
 */
import type { InstallConfig, LetterConfig } from "./calc-config";
import type { InstallResult } from "./install";
import type { DerivedItem, ItemCalc } from "./item-calc";
import type { LetterResult } from "./letter";
import { areaM2, minutesFromProduct, type Basis, type ItemResult } from "./pricing";
import type { ProductRow } from "./quote-build";

type Dims = { widthCm: number; heightCm: number; linearM: number };
type Costs = {
  type: string;
  machineMinutes: number;
  laborMinutes: number;
  extraCost: number;
  marginPercent: number;
  materials: { materialId: number; basis: Basis; factor: number }[];
};
/** Item já gravado (pode ter sido ajustado por um gestor). */
export type StoredItem = Dims & Costs & { productId: number | null; calcKind: ItemCalc["kind"] | null };

function productMinutes(p: ProductRow, dims: Dims) {
  const d = { areaM2: areaM2(dims.widthCm, dims.heightCm), linearM: dims.linearM };
  return {
    machineMinutes: minutesFromProduct({ fixed: Number(p.machineMinutesFixed), perM2: Number(p.machineMinutesPerM2), perM: Number(p.machineMinutesPerM) }, d),
    laborMinutes: minutesFromProduct({ fixed: Number(p.laborMinutesFixed), perM2: Number(p.laborMinutesPerM2), perM: Number(p.laborMinutesPerM) }, d),
  };
}
const same = (a: number, b: number) => Math.abs(a - b) < 0.01;

/** Custos de um item do operador, sem usar nada do que o navegador mandou além de produto, medidas e calculadora. */
export function trustedCosts(
  it: Dims & { productId: number | null; calcKind: ItemCalc["kind"] | null },
  stored: StoredItem | undefined,
  product: ProductRow | undefined,
  defaultMargin: number,
): Costs {
  const empty: Costs = { type: "OUTRO", machineMinutes: 0, laborMinutes: 0, extraCost: 0, marginPercent: defaultMargin, materials: [] };
  if (it.calcKind) return { ...empty, type: it.calcKind, marginPercent: stored?.calcKind === it.calcKind ? stored.marginPercent : defaultMargin };
  // mesmo produto de antes: mantém os ajustes do gestor
  if (stored && !stored.calcKind && stored.productId === it.productId) {
    const { type, machineMinutes, laborMinutes, extraCost, marginPercent, materials } = stored;
    const kept = { type, machineMinutes, laborMinutes, extraCost, marginPercent, materials };
    if (!product) return kept;
    // tempos que vieram do modelo acompanham a medida nova; os ajustados à mão ficam
    const before = productMinutes(product, stored);
    const now = productMinutes(product, it);
    return {
      ...kept,
      machineMinutes: same(before.machineMinutes, machineMinutes) ? now.machineMinutes : machineMinutes,
      laborMinutes: same(before.laborMinutes, laborMinutes) ? now.laborMinutes : laborMinutes,
    };
  }
  if (!product) return empty;
  return {
    ...empty,
    ...productMinutes(product, it),
    type: product.type,
    marginPercent: product.marginPercent != null ? Number(product.marginPercent) : defaultMargin,
    materials: product.materials,
  };
}

export type LimitedPreviewItem = {
  areaM2: number;
  unitPrice: number;
  totalPrice: number;
  /** só no corte para terceiros, que mostra o tempo cobrado */
  machineMinutes: number;
  letter?: LetterResult;
  install?: InstallResult;
};
export type LimitedPreview = { items: LimitedPreviewItem[]; subtotal: number; total: number };

/** Prévia para o operador: preço e medidas, sem nenhum valor de custo. */
export function redactPreview(result: ItemResult, calcKind: ItemCalc["kind"] | null, d: DerivedItem | null): LimitedPreviewItem {
  return {
    areaM2: result.areaM2,
    unitPrice: result.unitPrice,
    totalPrice: result.totalPrice,
    machineMinutes: calcKind === "CORTE_TERCEIROS" ? (d?.machineMinutes ?? 0) : 0,
    letter: d?.letter && { ...d.letter, materials: [], powerSupplies: null, printCost: 0, machineMinutes: 0, laborMinutes: 0 },
    install: d?.install && {
      ...d.install,
      laborMinutes: 0, travelCost: 0, fixingCost: 0, electricalCost: 0, epiCost: 0, extraCost: 0, equipmentCost: 0, passThroughCost: 0,
    },
  };
}

/** Configurações das calculadoras só com o que a tela do operador desenha: nomes e opções. */
export function redactCalcConfig(cfg: { letter: LetterConfig; install: InstallConfig }): { letter: LetterConfig; install: InstallConfig } {
  const { letter: l, install: i } = cfg;
  return {
    letter: {
      fonts: l.fonts,
      materials: l.materials,
      refPricePerCmMin: l.refPricePerCmMin,
      refPricePerCmMax: l.refPricePerCmMax,
      sheetYield: 0,
      ledModulesPerM2: { FRONTAL: 0, BACKLIGHT: 0, FRONTAL_LATERAL: 0, SEM_LUZ: 0 },
      ledWattsPerModule: 0, powerMargin: 0, cutMinutesPerM: 0, assemblyMinutesPerM: 0, ledMinutesPerLetter: 0, paintMinutesPerM2: 0,
      testMinutesPerJob: 0, paintLitersPerM2: 0, glueLitersPerM2: 0, cableMetersPerLetter: 0,
      powerSupplies: [],
      print: { density: 0, wallMm: 0, gramsPerHour: 0, printerHourCost: 0, wastePercent: 0, assemblyMinutesPerM: 0 },
    },
    install: {
      positions: i.positions.map((p) => ({ name: p.name, minutesPerPiece: 0, minutesPerM2: 0 })),
      surfaces: i.surfaces.map((s) => ({ name: s.name, multiplier: 0 })),
      equipment: i.equipment.map((e) => ({ name: e.name, dailyRate: 0, freight: 0 })),
      heightBands: [],
      riskMultipliers: { BAIXO: 0, MEDIO: 0, ALTO: 0, CRITICO: 0 },
      scheduleMultipliers: { COMERCIAL: 0, NOTURNO: 0, DOMINGO: 0 },
      costPerKm: 0, avgSpeedKmh: 0, epiPercent: 0, fixingCostPerPiece: 0, electricalCostPerM: 0, electricalMinutesPerM: 0, passThroughMarginPercent: 0,
    },
  };
}
