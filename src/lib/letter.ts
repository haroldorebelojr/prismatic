/** Calculadora de letra caixa: das medidas e escolhas até insumos e tempos. */
import type { Fabrication, LetterConfig, Lighting, PowerSupply } from "./calc-config";
import type { MaterialLineInput } from "./pricing";

export type LetterInput = {
  text: string;
  /** usado quando > 0, no lugar da contagem do texto (ex.: logotipo) */
  letterCount: number;
  heightCm: number;
  fontIndex: number;
  depthCm: number;
  lighting: Lighting;
  frontMaterialId: number | null;
  backMaterialId: number | null;
  sideMaterialId: number | null;
  paintSide: boolean;
  /** como a caixa é feita; ausente em orçamentos antigos = laser */
  fabrication?: Fabrication;
};

export type MaterialInfo = { id: number; name: string; unit: string; unitCost: number };

export type LetterResult = {
  letters: number;
  widthCm: number;
  frontAreaM2: number;
  perimeterM: number;
  sideAreaM2: number;
  ledModules: number;
  watts: number;
  powerSupplies: { materialId: number; watts: number; count: number } | null;
  machineMinutes: number;
  laborMinutes: number;
  /** filamento impresso (kg, já com a perda) */
  printKg: number;
  printMinutes: number;
  /** horas de impressora × custo da hora: entra como extra */
  printCost: number;
  materials: MaterialLineInput[];
  warnings: string[];
};

const r4 = (n: number) => Math.round(n * 10000) / 10000;
const pos = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

export function countLetters(text: string) {
  return [...text].filter((c) => /\S/.test(c)).length;
}

/** Fonte que cobre a potência: a menor que basta, ou várias da maior. */
export function pickPowerSupply(watts: number, supplies: PowerSupply[]) {
  const valid = supplies.filter((s): s is { materialId: number; watts: number } => !!s.materialId && s.watts > 0).sort((a, b) => a.watts - b.watts);
  if (!valid.length || watts <= 0) return null;
  const single = valid.find((s) => s.watts >= watts);
  if (single) return { ...single, count: 1 };
  const biggest = valid[valid.length - 1];
  return { ...biggest, count: Math.ceil(watts / biggest.watts) };
}

export function computeLetter(input: LetterInput, cfg: LetterConfig, mats: Map<number, MaterialInfo>): LetterResult {
  const warnings: string[] = [];
  const font = cfg.fonts[input.fontIndex] ?? cfg.fonts[0];
  const letters = input.letterCount > 0 ? Math.round(input.letterCount) : countLetters(input.text);
  const h = pos(input.heightCm);
  const widthCm = h * font.widthFactor;
  const frontAreaM2 = r4(((h * widthCm) / 10000) * font.fillFactor * letters);
  const perimeterM = r4((h / 100) * font.perimeterFactor * letters);
  const sideAreaM2 = r4(perimeterM * (pos(input.depthCm) / 100));
  const yieldF = cfg.sheetYield > 0 ? Math.min(cfg.sheetYield, 1) : 1;
  const lit = input.lighting !== "SEM_LUZ";

  const lines: MaterialLineInput[] = [];
  const add = (id: number | null | undefined, consumption: number, label: string) => {
    if (!id || consumption <= 0) return;
    const m = mats.get(id);
    if (!m) {
      warnings.push(`Insumo de ${label} não encontrado ou inativo.`);
      return;
    }
    lines.push({ materialId: m.id, name: m.name, unit: m.unit, unitCost: m.unitCost, basis: "UNIT", factor: r4(consumption) });
  };
  /** Consumo de uma chapa/fita conforme a unidade do insumo escolhido. */
  const sheet = (id: number | null, areaM2: number, lengthM: number) => {
    const m = id ? mats.get(id) : undefined;
    if (!m) return 0;
    if (m.unit === "M2") return areaM2 / yieldF;
    if (m.unit === "M") return lengthM * 1.05;
    if (m.unit === "KG") return printedKg(areaM2);
    return letters;
  };
  /** 1 m² × 1 mm = 1.000 cm³; × g/cm³ = kg */
  const printedKg = (areaM2: number) => areaM2 * pos(cfg.print.wallMm) * pos(cfg.print.density) * (1 + pos(cfg.print.wastePercent) / 100);
  const isKg = (id: number | null) => (id ? mats.get(id)?.unit === "KG" : false);
  const printed = input.fabrication === "IMPRESSAO_3D";
  if (printed && !isKg(input.sideMaterialId)) warnings.push("Impressão 3D: escolha um filamento (PETG, em kg) para a lateral.");
  if (!printed && isKg(input.sideMaterialId)) warnings.push("Lateral em filamento: mude a fabricação para Impressão 3D.");

  add(input.frontMaterialId, sheet(input.frontMaterialId, frontAreaM2, perimeterM), "frente");
  add(input.backMaterialId, sheet(input.backMaterialId, frontAreaM2, perimeterM), "fundo");
  add(input.sideMaterialId, sheet(input.sideMaterialId, sideAreaM2, perimeterM), "lateral");

  const ledModules = lit ? Math.ceil(frontAreaM2 * pos(cfg.ledModulesPerM2[input.lighting])) : 0;
  const watts = r4(ledModules * pos(cfg.ledWattsPerModule) * (cfg.powerMargin > 0 ? cfg.powerMargin : 1));
  const ps = lit ? pickPowerSupply(watts, cfg.powerSupplies) : null;
  if (lit) {
    add(cfg.materials.led, ledModules, "módulo de LED");
    if (ps) add(ps.materialId, ps.count, "fonte");
    else if (watts > 0) warnings.push("Cadastre as fontes em Configurações → Letra caixa para o sistema escolher a fonte.");
    add(cfg.materials.cable, letters * pos(cfg.cableMetersPerLetter), "cabo");
  }
  add(cfg.materials.glue, frontAreaM2 * pos(cfg.glueLitersPerM2), "cola");
  if (input.paintSide) add(cfg.materials.paint, sideAreaM2 * pos(cfg.paintLitersPerM2), "tinta");

  const cutParts = (input.frontMaterialId && !isKg(input.frontMaterialId) ? 1 : 0) + (input.backMaterialId && !isKg(input.backMaterialId) ? 1 : 0);
  const machineMinutes = r4(perimeterM * pos(cfg.cutMinutesPerM) * cutParts);
  const printKg = r4(
    (isKg(input.frontMaterialId) ? printedKg(frontAreaM2) : 0) +
      (isKg(input.backMaterialId) ? printedKg(frontAreaM2) : 0) +
      (isKg(input.sideMaterialId) ? printedKg(sideAreaM2) : 0),
  );
  const printMinutes = cfg.print.gramsPerHour > 0 ? r4(((printKg * 1000) / cfg.print.gramsPerHour) * 60) : 0;
  const printCost = Math.round((printMinutes / 60) * pos(cfg.print.printerHourCost) * 100) / 100;
  const assemblyPerM = isKg(input.sideMaterialId) ? pos(cfg.print.assemblyMinutesPerM) : pos(cfg.assemblyMinutesPerM);
  const laborMinutes = r4(
    perimeterM * assemblyPerM +
      (lit ? letters * pos(cfg.ledMinutesPerLetter) : 0) +
      (input.paintSide ? sideAreaM2 * pos(cfg.paintMinutesPerM2) : 0) +
      (letters > 0 ? pos(cfg.testMinutesPerJob) : 0),
  );
  if (letters === 0) warnings.push("Digite o texto ou a quantidade de letras.");

  return {
    letters,
    widthCm: r4(widthCm),
    frontAreaM2,
    perimeterM,
    sideAreaM2,
    ledModules,
    watts,
    powerSupplies: ps,
    machineMinutes,
    laborMinutes,
    printKg,
    printMinutes,
    printCost,
    materials: lines,
    warnings,
  };
}
