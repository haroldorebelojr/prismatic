import { describe, expect, it } from "vitest";
import { addBusinessDays, newCostAfterPurchase, requirementsFor, STOCK_STATUS, suggestedPurchase, sumRequirements, weightedAverageCost } from "./operations";

describe("custo do insumo ao comprar", () => {
  it("média ponderada", () => {
    // 2 m² a R$ 200 + 4 m² a R$ 230 = R$ 220/m²
    expect(weightedAverageCost(2, 200, 4, 230)).toBe(220);
  });
  it("saldo zerado ou negativo usa o preço da compra", () => {
    expect(weightedAverageCost(0, 200, 4, 230)).toBe(230);
    expect(weightedAverageCost(-1, 200, 4, 230)).toBe(230);
  });
  it("modos", () => {
    expect(newCostAfterPurchase("ULTIMO", 2, 200, 4, 230)).toBe(230);
    expect(newCostAfterPurchase("NAO", 2, 200, 4, 230)).toBe(200);
  });
});

describe("insumos da ordem de produção", () => {
  const snap = [
    { materialId: 1, name: "Acrílico", unit: "M2", basis: "AREA" as const, factor: 1, unitCost: 200, consumption: 0.5, cost: 100 },
    { materialId: 2, name: "Fita", unit: "M", basis: "UNIT" as const, factor: 3, unitCost: 6, consumption: 3, cost: 18 },
    { materialId: 1, name: "Acrílico", unit: "M2", basis: "UNIT" as const, factor: 0.1, unitCost: 200, consumption: 0.1, cost: 20 },
  ];
  it("multiplica pela quantidade e junta o mesmo insumo", () => {
    expect(requirementsFor(snap, 2)).toEqual([
      { materialId: 1, name: "Acrílico", unit: "M2", quantity: 1.2 },
      { materialId: 2, name: "Fita", unit: "M", quantity: 6 },
    ]);
  });
  it("soma vários itens", () => {
    expect(sumRequirements([requirementsFor(snap, 1), requirementsFor(snap, 1)]).find((r) => r.materialId === 2)?.quantity).toBe(6);
  });
});

describe("sugestão de compra", () => {
  it("volta ao mínimo descontando reservas e o que já está a caminho", () => {
    expect(suggestedPurchase({ id: 1, stock: 5, min: 4, reserved: 3, onOrder: 0 })).toBe(2);
    expect(suggestedPurchase({ id: 1, stock: 5, min: 4, reserved: 3, onOrder: 2 })).toBe(0);
    expect(suggestedPurchase({ id: 1, stock: 1, min: 0, reserved: 3, onOrder: 0 })).toBe(2);
    expect(suggestedPurchase({ id: 1, stock: 10, min: 4, reserved: 0, onOrder: 0 })).toBe(0);
  });
  it("situação", () => {
    expect(STOCK_STATUS({ id: 1, stock: 1, min: 0, reserved: 3, onOrder: 0 })).toBe("FALTA");
    expect(STOCK_STATUS({ id: 1, stock: 3, min: 4, reserved: 0, onOrder: 0 })).toBe("BAIXO");
    expect(STOCK_STATUS({ id: 1, stock: 5, min: 4, reserved: 0, onOrder: 0 })).toBe("OK");
  });
});

describe("prazo", () => {
  it("conta só dias úteis", () => {
    // sexta 2026-12-11 + 3 dias úteis = quarta 2026-12-16
    expect(addBusinessDays(new Date("2026-12-11T15:00:00Z"), 3)).toBe("2026-12-16");
  });
});
