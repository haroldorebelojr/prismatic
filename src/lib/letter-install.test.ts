import { describe, expect, it } from "vitest";
import { DEFAULT_INSTALL_CONFIG, DEFAULT_LETTER_CONFIG, type LetterConfig } from "./calc-config";
import { computeInstall, heightMultiplier } from "./install";
import { computeLetter, countLetters, pickPowerSupply, type MaterialInfo } from "./letter";
import { priceItem } from "./pricing";

const mats = new Map<number, MaterialInfo>(
  [
    { id: 1, name: "Acrílico leitoso 3 mm", unit: "M2", unitCost: 210 },
    { id: 2, name: "ACM 3 mm", unit: "M2", unitCost: 120 },
    { id: 3, name: "Fita de alumínio", unit: "M", unitCost: 6 },
    { id: 4, name: "Módulo LED", unit: "UN", unitCost: 2.5 },
    { id: 5, name: "Cabo", unit: "M", unitCost: 2.5 },
    { id: 6, name: "Cola PU", unit: "L", unitCost: 60 },
    { id: 7, name: "Tinta PU", unit: "L", unitCost: 120 },
    { id: 10, name: "Fonte 60W", unit: "UN", unitCost: 45 },
    { id: 11, name: "Fonte 120W", unit: "UN", unitCost: 75 },
    { id: 12, name: "PETG branco", unit: "KG", unitCost: 110 },
  ].map((m) => [m.id, m]),
);

const cfg: LetterConfig = {
  ...DEFAULT_LETTER_CONFIG,
  materials: { front: 1, back: 2, side: 3, led: 4, cable: 5, glue: 6, paint: 7, petg: 12 },
  powerSupplies: [{ materialId: 10, watts: 60 }, { materialId: 11, watts: 120 }],
};

const settings = { machineHourCost: 60, laborHourCost: 35, wastePercent: 10, taxPercent: 6, commissionPercent: 0 };

describe("letra caixa", () => {
  it("conta letras sem espaços", () => {
    expect(countLetters("FORÇA TOTAL")).toBe(10);
  });

  it("reproduz o exemplo FORÇA TOTAL do documento", () => {
    const r = computeLetter(
      { text: "FORÇA TOTAL", letterCount: 0, heightCm: 60, fontIndex: 0, depthCm: 8, lighting: "FRONTAL", frontMaterialId: 1, backMaterialId: 2, sideMaterialId: 3, paintSide: true },
      cfg,
      mats,
    );
    expect(r.letters).toBe(10);
    expect(r.frontAreaM2).toBeCloseTo(1.485, 3);
    expect(r.perimeterM).toBeCloseTo(19.2, 3);
    expect(r.ledModules).toBe(104);
    expect(r.powerSupplies).toEqual({ materialId: 11, watts: 120, count: 1 });
    const p = priceItem(
      { quantity: 1, widthCm: 0, heightCm: 0, linearM: 0, machineMinutes: r.machineMinutes, laborMinutes: r.laborMinutes, extraCost: 0, marginPercent: 35, materials: r.materials },
      settings,
    );
    expect(p.unitCost).toBeCloseTo(1704.8, 0);
    expect(p.unitPrice).toBeCloseTo(2889.4, 0);
  });

  it("sem luz não usa LED nem fonte", () => {
    const r = computeLetter(
      { text: "ABC", letterCount: 0, heightCm: 30, fontIndex: 0, depthCm: 5, lighting: "SEM_LUZ", frontMaterialId: 1, backMaterialId: null, sideMaterialId: 3, paintSide: false },
      cfg,
      mats,
    );
    expect(r.ledModules).toBe(0);
    expect(r.materials.map((m) => m.materialId)).toEqual([1, 3, 6]);
  });

  it("impressão 3D: lateral em PETG pelo peso, horas de impressora e sem corte da lateral", () => {
    const base = { text: "FORÇA TOTAL", letterCount: 0, heightCm: 60, fontIndex: 0, depthCm: 8, lighting: "FRONTAL" as const, frontMaterialId: 1, backMaterialId: 2, paintSide: false };
    const r = computeLetter({ ...base, sideMaterialId: 12, fabrication: "IMPRESSAO_3D" }, cfg, mats);
    // lateral 1,536 m² × 2 mm × 1,27 g/cm³ × 1,10 = 4,2916 kg
    expect(r.printKg).toBeCloseTo(4.2916, 3);
    expect(r.materials.find((m) => m.materialId === 12)?.factor).toBeCloseTo(4.2916, 3);
    // 4.291,6 g ÷ 30 g/h = 143 h × R$ 4
    expect(r.printMinutes / 60).toBeCloseTo(143.05, 1);
    expect(r.printCost).toBeCloseTo(572.2, 0);
    expect(r.warnings).toEqual([]);
    const laser = computeLetter({ ...base, sideMaterialId: 3, fabrication: "LASER" }, cfg, mats);
    expect(r.machineMinutes).toBe(laser.machineMinutes);
    expect(r.laborMinutes).toBeLessThan(laser.laborMinutes);
    expect(computeLetter({ ...base, sideMaterialId: 3, fabrication: "IMPRESSAO_3D" }, cfg, mats).warnings.length).toBe(1);
  });

  it("usa várias fontes quando uma não basta", () => {
    expect(pickPowerSupply(300, cfg.powerSupplies)).toEqual({ materialId: 11, watts: 120, count: 3 });
  });
});

describe("instalação", () => {
  it("faixas de altura", () => {
    expect(heightMultiplier(1.5, DEFAULT_INSTALL_CONFIG)).toBe(1);
    expect(heightMultiplier(5, DEFAULT_INSTALL_CONFIG)).toBe(1.4);
    expect(heightMultiplier(20, DEFAULT_INSTALL_CONFIG)).toBe(1.7);
  });

  it("reproduz o exemplo do documento", () => {
    const r = computeInstall(
      { distanceKm: 15, heightM: 5, positionIndex: 1, surfaceIndex: 0, pieces: 10, areaM2: 1.485, risk: "MEDIO", schedule: "COMERCIAL", team: 2, equipmentIndex: 2, equipmentDays: 1, electricalM: 0, fees: 0 },
      DEFAULT_INSTALL_CONFIG,
      35,
    );
    expect(r.baseMinutes).toBeCloseTo(359.4, 1);
    expect(r.travelMinutes).toBe(120);
    expect(r.passThroughCost).toBe(650);
    const p = priceItem(
      { quantity: 1, widthCm: 0, heightCm: 0, linearM: 0, machineMinutes: 0, laborMinutes: r.laborMinutes, extraCost: r.extraCost, marginPercent: 35, materials: [], passThroughCost: r.passThroughCost, passThroughMarginPercent: 15 },
      settings,
    );
    // ≈ R$ 2.372 no documento (6 h redondas lá; aqui 5,99 h)
    expect(p.unitPrice).toBeGreaterThan(2360);
    expect(p.unitPrice).toBeLessThan(2380);
  });
});

import { deriveCalcItem as derive2 } from "./item-calc";
describe("locação, terceirizado e corte para terceiros", () => {
  const ctx2 = { letter: { cutMinutesPerM: 2 } as never, install: {} as never, materials: new Map([[7, { id: 7, name: "Acrílico 3mm", unit: "M2" as const, unitCost: 200 }]]), laborHourCost: 30 };
  it("locação: custo e preço por diárias", () => {
    const d = derive2({ kind: "LOCACAO", input: { equipment: "Neon", dailyPrice: 300, days: 2, setupPrice: 150, dailyCost: 50, setupCost: 20, deposit: 500 } }, ctx2);
    expect(d.extraCost).toBe(120);
    expect(d.fixedUnitPrice).toBe(750);
  });
  it("terceirizado: custo do terceiro", () => {
    expect(derive2({ kind: "TERCEIRIZADO", input: { service: "Montagem", supplierId: null, cost: 400 } }, ctx2).extraCost).toBe(400);
  });
  it("corte para terceiros: tempo de máquina e chapa opcional", () => {
    const d = derive2({ kind: "CORTE_TERCEIROS", input: { cutMeters: 12, setupMinutes: 10, ownMaterialId: 7, widthCm: 100, heightCm: 50 } }, ctx2);
    expect(d.machineMinutes).toBe(34);
    expect(d.materials[0].factor).toBe(0.5);
  });
});
