/** Liga as calculadoras (letra caixa, instalação) a um item de orçamento. */
import type { InstallConfig, LetterConfig } from "./calc-config";
import { computeInstall, type InstallInput, type InstallResult } from "./install";
import { computeLetter, type LetterInput, type LetterResult, type MaterialInfo } from "./letter";
import type { MaterialLineInput } from "./pricing";

/** Locação de equipamento (neon, letreiro, totem para eventos): preço de tabela por diária. */
export type RentalInput = { equipment: string; dailyPrice: number; days: number; setupPrice: number; dailyCost: number; setupCost: number; deposit: number };
/** Serviço comprado de terceiro (montagem, pintura, solda...) e revendido com margem. */
export type OutsourcedInput = { service: string; supplierId: number | null; cost: number };
/** Corte a laser para terceiros: cobra o tempo de máquina; o material pode ser do cliente ou seu. */
export type CutServiceInput = { cutMeters: number; setupMinutes: number; ownMaterialId: number | null; widthCm: number; heightCm: number };

export type ItemCalc =
  | { kind: "LETRA_CAIXA"; input: LetterInput }
  | { kind: "INSTALACAO"; input: InstallInput }
  | { kind: "LOCACAO"; input: RentalInput }
  | { kind: "TERCEIRIZADO"; input: OutsourcedInput }
  | { kind: "CORTE_TERCEIROS"; input: CutServiceInput };

export type CalcContext = {
  letter: LetterConfig;
  install: InstallConfig;
  materials: Map<number, MaterialInfo>;
  laborHourCost: number;
};

export type DerivedItem = {
  materials: MaterialLineInput[];
  machineMinutes: number;
  laborMinutes: number;
  extraCost: number;
  passThroughCost: number;
  passThroughMarginPercent: number;
  fixedUnitPrice?: number;
  letter?: LetterResult;
  install?: InstallResult;
};

const pos = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

export function deriveCalcItem(calc: ItemCalc, ctx: CalcContext): DerivedItem {
  const none = { materials: [], machineMinutes: 0, laborMinutes: 0, extraCost: 0, passThroughCost: 0, passThroughMarginPercent: 0 };
  if (calc.kind === "LOCACAO") {
    const i = calc.input;
    const days = Math.max(1, pos(i.days));
    return { ...none, extraCost: pos(i.dailyCost) * days + pos(i.setupCost), fixedUnitPrice: pos(i.dailyPrice) * days + pos(i.setupPrice) };
  }
  if (calc.kind === "TERCEIRIZADO") return { ...none, extraCost: pos(calc.input.cost) };
  if (calc.kind === "CORTE_TERCEIROS") {
    const i = calc.input;
    const m = i.ownMaterialId ? ctx.materials.get(i.ownMaterialId) : undefined;
    const area = Math.round(((pos(i.widthCm) * pos(i.heightCm)) / 10000) * 10000) / 10000;
    return {
      ...none,
      machineMinutes: Math.round((pos(i.cutMeters) * ctx.letter.cutMinutesPerM + pos(i.setupMinutes)) * 100) / 100,
      materials: m && area ? [{ materialId: m.id, name: m.name, unit: m.unit, unitCost: m.unitCost, basis: "UNIT" as const, factor: area }] : [],
    };
  }
  if (calc.kind === "LETRA_CAIXA") {
    const r = computeLetter(calc.input, ctx.letter, ctx.materials);
    return {
      materials: r.materials,
      machineMinutes: r.machineMinutes,
      laborMinutes: r.laborMinutes,
      extraCost: r.printCost,
      passThroughCost: 0,
      passThroughMarginPercent: 0,
      letter: r,
    };
  }
  const r = computeInstall(calc.input, ctx.install, ctx.laborHourCost);
  return {
    materials: [],
    machineMinutes: 0,
    laborMinutes: r.laborMinutes,
    extraCost: r.extraCost,
    passThroughCost: r.passThroughCost,
    passThroughMarginPercent: ctx.install.passThroughMarginPercent,
    install: r,
  };
}

export function defaultLetterInput(cfg: LetterConfig): LetterInput {
  return {
    text: "",
    letterCount: 0,
    heightCm: 40,
    fontIndex: 0,
    depthCm: 8,
    lighting: "FRONTAL",
    frontMaterialId: cfg.materials.front,
    backMaterialId: cfg.materials.back,
    sideMaterialId: cfg.materials.side,
    paintSide: true,
    fabrication: "LASER",
  };
}

export function defaultInstallInput(cfg: InstallConfig, from?: { pieces: number; areaM2: number }): InstallInput {
  const fachada = cfg.positions.findIndex((p) => /fachada/i.test(p.name));
  return {
    distanceKm: 10,
    heightM: 3,
    positionIndex: fachada >= 0 ? fachada : 0,
    surfaceIndex: 0,
    pieces: from?.pieces ?? 1,
    areaM2: Math.round((from?.areaM2 ?? 0) * 1000) / 1000,
    risk: "MEDIO",
    schedule: "COMERCIAL",
    team: 2,
    equipmentIndex: 0,
    equipmentDays: 1,
    electricalM: 0,
    fees: 0,
  };
}

export function defaultRentalInput(): RentalInput {
  return { equipment: "", dailyPrice: 0, days: 1, setupPrice: 0, dailyCost: 0, setupCost: 0, deposit: 0 };
}
export function defaultOutsourcedInput(): OutsourcedInput {
  return { service: "", supplierId: null, cost: 0 };
}
export function defaultCutServiceInput(): CutServiceInput {
  return { cutMeters: 0, setupMinutes: 10, ownMaterialId: null, widthCm: 0, heightCm: 0 };
}
