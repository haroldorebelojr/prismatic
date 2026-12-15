import { describe, expect, it } from "vitest";
import { areaM2, consumptionFor, minutesFromProduct, priceItem, quoteTotals } from "./pricing";

const settings = {
  machineHourCost: 60,
  laborHourCost: 30,
  wastePercent: 10,
  taxPercent: 6,
  commissionPercent: 4,
};

describe("areaM2", () => {
  it("converte cm em m²", () => {
    expect(areaM2(100, 50)).toBe(0.5);
    expect(areaM2(-10, 50)).toBe(0);
  });
});

describe("consumptionFor", () => {
  const dims = { areaM2: 0.5, linearM: 3 };
  it("usa a base certa", () => {
    expect(consumptionFor("AREA", 1, dims)).toBe(0.5);
    expect(consumptionFor("LINEAR", 1.1, dims)).toBe(3.3);
    expect(consumptionFor("UNIT", 2, dims)).toBe(2);
  });
});

describe("priceItem", () => {
  it("placa de acrílico cortada a laser", () => {
    const r = priceItem(
      {
        quantity: 2,
        widthCm: 100,
        heightCm: 50,
        linearM: 0,
        machineMinutes: 30,
        laborMinutes: 20,
        extraCost: 0,
        marginPercent: 30,
        materials: [
          { materialId: 1, name: "Acrílico 3mm", unit: "M2", unitCost: 200, basis: "AREA", factor: 1 },
        ],
      },
      settings,
    );
    // insumo 0,5 m² × 200 = 100; perda 10; máquina 30 min = 30; mão de obra 20 min = 10
    expect(r.materialCost).toBe(100);
    expect(r.wasteCost).toBe(10);
    expect(r.machineCost).toBe(30);
    expect(r.laborCost).toBe(10);
    expect(r.unitCost).toBe(150);
    // divisor: 1 − (30 + 6 + 4)% = 0,6 → 250
    expect(r.unitPrice).toBe(250);
    expect(r.totalPrice).toBe(500);
    expect(r.totalCost).toBe(300);
  });

  it("não divide por zero com deduções absurdas", () => {
    const r = priceItem(
      {
        quantity: 1, widthCm: 0, heightCm: 0, linearM: 0, machineMinutes: 0,
        laborMinutes: 0, extraCost: 10, marginPercent: 200, materials: [],
      },
      settings,
    );
    expect(Number.isFinite(r.unitPrice)).toBe(true);
    expect(r.deductionsPercent).toBe(95);
  });
});

describe("minutesFromProduct", () => {
  it("soma fixo, por m² e por metro", () => {
    expect(minutesFromProduct({ fixed: 10, perM2: 20, perM: 5 }, { areaM2: 0.5, linearM: 2 })).toBe(30);
  });
});

describe("quoteTotals", () => {
  it("aplica desconto limitado ao subtotal", () => {
    const t = quoteTotals([{ totalPrice: 100, totalCost: 60 }, { totalPrice: 50, totalCost: 20 }], 30);
    expect(t).toEqual({ subtotal: 150, discount: 30, total: 120, totalCost: 80, profit: 40 });
    expect(quoteTotals([{ totalPrice: 10, totalCost: 5 }], 99).total).toBe(0);
  });
});

describe("parceiro e locação", () => {
  const base = { quantity: 1, widthCm: 0, heightCm: 0, linearM: 0, machineMinutes: 0, laborMinutes: 0, extraCost: 100, marginPercent: 30, materials: [] };
  it("comissão do parceiro entra no divisor do preço", () => {
    const sem = priceItem(base, settings);
    const com = priceItem(base, { ...settings, partnerCommissionPercent: 10 });
    expect(sem.unitPrice).toBe(166.67); // 100 / (1 - 40%)
    expect(com.unitPrice).toBe(200); // 100 / (1 - 50%)
  });
  it("locação usa o preço fechado e só soma a comissão do parceiro", () => {
    const r = priceItem({ ...base, extraCost: 0, fixedUnitPrice: 750 }, { ...settings, partnerCommissionPercent: 10 });
    expect(r.unitPrice).toBe(833.33);
    expect(r.unitCost).toBe(0);
  });
});
