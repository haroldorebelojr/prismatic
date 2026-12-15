import { describe, expect, it } from "vitest";
import { DEFAULT_INSTALL_CONFIG, DEFAULT_LETTER_CONFIG } from "./calc-config";
import { deriveCalcItem, defaultInstallInput, defaultLetterInput, type CalcContext } from "./item-calc";
import { priceItem } from "./pricing";
import { redactCalcConfig, redactPreview, trustedCosts, type StoredItem } from "./quote-limited";

const product = {
  id: 1, name: "Placa", type: "PLACA", materials: [{ materialId: 7, basis: "AREA" as const, factor: 1.2 }],
  machineMinutesFixed: "5", machineMinutesPerM2: "10", machineMinutesPerM: "0", laborMinutesFixed: "20", laborMinutesPerM2: "0", laborMinutesPerM: "0", marginPercent: null,
};
const m1 = { widthCm: 100, heightCm: 100, linearM: 0 };
const m2 = { widthCm: 200, heightCm: 100, linearM: 0 };
const stored: StoredItem = { ...m1, productId: 1, calcKind: null, type: "PLACA", machineMinutes: 15, laborMinutes: 90, extraCost: 12, marginPercent: 28, materials: [{ materialId: 9, basis: "UNIT", factor: 2 }] };

describe("trustedCosts", () => {
  it("monta item novo a partir do produto, com a margem padrão", () => {
    expect(trustedCosts({ ...m2, productId: 1, calcKind: null }, undefined, product, 35)).toEqual({
      type: "PLACA", machineMinutes: 25, laborMinutes: 20, extraCost: 0, marginPercent: 35, materials: product.materials,
    });
  });
  it("usa a margem própria do produto quando existe", () => {
    expect(trustedCosts({ ...m1, productId: 1, calcKind: null }, undefined, { ...product, marginPercent: "50" }, 35).marginPercent).toBe(50);
  });
  it("mantém os ajustes do gestor e só atualiza os tempos que vieram do modelo", () => {
    const r = trustedCosts({ ...m2, productId: 1, calcKind: null }, stored, product, 35);
    expect(r).toMatchObject({ machineMinutes: 25, laborMinutes: 90, extraCost: 12, marginPercent: 28, materials: stored.materials });
  });
  it("trocar o produto descarta os ajustes antigos", () => {
    expect(trustedCosts({ ...m1, productId: 1, calcKind: null }, { ...stored, productId: 2 }, product, 35)).toMatchObject({ extraCost: 0, marginPercent: 35, materials: product.materials });
  });
  it("calculadora mantém a margem gravada só se for a mesma", () => {
    const s = { ...stored, productId: null, calcKind: "LETRA_CAIXA" as const };
    expect(trustedCosts({ ...m1, productId: null, calcKind: "LETRA_CAIXA" }, s, undefined, 35).marginPercent).toBe(28);
    expect(trustedCosts({ ...m1, productId: null, calcKind: "INSTALACAO" }, s, undefined, 35).marginPercent).toBe(35);
  });
});

describe("o que vai para o navegador do operador", () => {
  const ctx: CalcContext = {
    letter: { ...DEFAULT_LETTER_CONFIG, materials: { ...DEFAULT_LETTER_CONFIG.materials, front: 7 } }, install: DEFAULT_INSTALL_CONFIG,
    materials: new Map([[7, { id: 7, name: "Acrílico", unit: "M2", unitCost: 321.77 }]]), laborHourCost: 43.21,
  };
  const ps = { machineHourCost: 87.65, laborHourCost: 43.21, wastePercent: 10, taxPercent: 6, commissionPercent: 5 };
  it("prévia tem preço e medidas, sem custos", () => {
    for (const calc of [
      { kind: "LETRA_CAIXA" as const, input: { ...defaultLetterInput(ctx.letter), text: "ABC" } },
      { kind: "INSTALACAO" as const, input: { ...defaultInstallInput(ctx.install), fees: 50, equipmentIndex: 2 } },
    ]) {
      const d = deriveCalcItem(calc, ctx);
      const r = priceItem({ ...d, quantity: 1, widthCm: 0, heightCm: 0, linearM: 0, marginPercent: 35 }, ps);
      const p = redactPreview(r, calc.kind, d);
      expect(p.unitPrice).toBeGreaterThan(0);
      const flat = JSON.stringify(p);
      expect(flat).not.toContain("321.77");
      for (const [k, v] of [...flat.matchAll(/"(\w*(?:[cC]ost|laborMinutes))":([\d.]+)/g)].map((m) => [m[1], m[2]])) expect(`${k}=${v}`).toBe(`${k}=0`);
    }
  });
  it("configurações mantêm nomes e zeram valores", () => {
    const c = redactCalcConfig(ctx);
    expect(c.install.equipment.map((e) => e.name)).toEqual(DEFAULT_INSTALL_CONFIG.equipment.map((e) => e.name));
    expect(c.install.equipment.every((e) => e.dailyRate === 0 && e.freight === 0)).toBe(true);
    expect(c.letter.fonts).toHaveLength(DEFAULT_LETTER_CONFIG.fonts.length);
    expect(c.letter.print.printerHourCost).toBe(0);
  });
});
