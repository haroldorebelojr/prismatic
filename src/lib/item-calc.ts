/** Liga as calculadoras (letra caixa, instalação) a um item de orçamento. */
import type { InstallConfig, LetterConfig } from "./calc-config";
import { computeInstall, type InstallInput, type InstallResult } from "./install";
import { computeLetter, type LetterInput, type LetterResult, type MaterialInfo } from "./letter";
import type { MaterialLineInput } from "./pricing";

export type ItemCalc = { kind: "LETRA_CAIXA"; input: LetterInput } | { kind: "INSTALACAO"; input: InstallInput };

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
  letter?: LetterResult;
  install?: InstallResult;
};

export function deriveCalcItem(calc: ItemCalc, ctx: CalcContext): DerivedItem {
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
