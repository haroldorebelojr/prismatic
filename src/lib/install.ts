/** Calculadora de instalação: distância, altura, posição, risco, horário e equipamento. */
import type { InstallConfig, Risk, Schedule } from "./calc-config";

export type InstallInput = {
  distanceKm: number;
  heightM: number;
  positionIndex: number;
  surfaceIndex: number;
  pieces: number;
  areaM2: number;
  risk: Risk;
  schedule: Schedule;
  team: number;
  equipmentIndex: number;
  equipmentDays: number;
  electricalM: number;
  /** ART, licença municipal etc., repassados */
  fees: number;
};

export type InstallResult = {
  heightMultiplier: number;
  baseMinutes: number;
  workMinutes: number;
  travelMinutes: number;
  electricalMinutes: number;
  laborMinutes: number;
  travelCost: number;
  fixingCost: number;
  electricalCost: number;
  epiCost: number;
  extraCost: number;
  equipmentCost: number;
  passThroughCost: number;
  warnings: string[];
};

const r2 = (n: number) => Math.round(n * 100) / 100;
const pos = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

export function heightMultiplier(heightM: number, cfg: InstallConfig) {
  const bands = [...cfg.heightBands].sort((a, b) => a.upToM - b.upToM);
  const band = bands.find((b) => heightM <= b.upToM) ?? bands[bands.length - 1];
  return band?.multiplier ?? 1;
}

/** Risco sugerido pela regra combinada (o vendedor pode trocar). */
export function suggestedRisk(heightM: number): Risk {
  if (heightM > 8) return "CRITICO";
  if (heightM > 2) return "MEDIO";
  return "BAIXO";
}

export function computeInstall(input: InstallInput, cfg: InstallConfig, laborHourCost: number): InstallResult {
  const warnings: string[] = [];
  const position = cfg.positions[input.positionIndex] ?? cfg.positions[0];
  const surface = cfg.surfaces[input.surfaceIndex] ?? cfg.surfaces[0];
  const equipment = cfg.equipment[input.equipmentIndex];
  const team = Math.max(1, Math.round(pos(input.team)));
  const hm = heightMultiplier(pos(input.heightM), cfg);

  const baseMinutes = (pos(input.pieces) * pos(position?.minutesPerPiece ?? 0) + pos(input.areaM2) * pos(position?.minutesPerM2 ?? 0)) * pos(surface?.multiplier ?? 1);
  const workMinutes = baseMinutes * hm * pos(cfg.riskMultipliers[input.risk]) * pos(cfg.scheduleMultipliers[input.schedule]) * team;
  const travelMinutes = cfg.avgSpeedKmh > 0 ? ((pos(input.distanceKm) * 2) / cfg.avgSpeedKmh) * 60 * team : 0;
  const electricalMinutes = pos(input.electricalM) * pos(cfg.electricalMinutesPerM);
  const laborMinutes = workMinutes + travelMinutes + electricalMinutes;

  const travelCost = pos(input.distanceKm) * 2 * pos(cfg.costPerKm);
  const fixingCost = pos(input.pieces) * pos(cfg.fixingCostPerPiece);
  const electricalCost = pos(input.electricalM) * pos(cfg.electricalCostPerM);
  const epiCost = (laborMinutes / 60) * pos(laborHourCost) * (pos(cfg.epiPercent) / 100);
  const equipmentCost = equipment ? pos(equipment.dailyRate) * Math.max(1, Math.round(pos(input.equipmentDays) || 1)) + pos(equipment.freight) : 0;

  if (input.heightM > 4 && (!equipment || equipment.dailyRate === 0))
    warnings.push("Altura acima de 4 m sem equipamento alugado: confira andaime ou plataforma.");
  if (pos(input.pieces) === 0 && pos(input.areaM2) === 0) warnings.push("Informe o número de peças ou a área a instalar.");

  return {
    heightMultiplier: hm,
    baseMinutes: r2(baseMinutes),
    workMinutes: r2(workMinutes),
    travelMinutes: r2(travelMinutes),
    electricalMinutes: r2(electricalMinutes),
    laborMinutes: r2(laborMinutes),
    travelCost: r2(travelCost),
    fixingCost: r2(fixingCost),
    electricalCost: r2(electricalCost),
    epiCost: r2(epiCost),
    extraCost: r2(travelCost + fixingCost + electricalCost + epiCost),
    equipmentCost: r2(equipmentCost),
    passThroughCost: r2(equipmentCost + pos(input.fees)),
    warnings,
  };
}
