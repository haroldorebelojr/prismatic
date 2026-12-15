import { describe, expect, it } from "vitest";
import { addMonths, cashflowWeeks, hourlyCost, quoteReceivables, splitInstallments, statusAfterPayment, weightedHourlyCost } from "./finance";

describe("financeiro", () => {
  it("situação do título", () => {
    expect(statusAfterPayment(100, 0)).toBe("ABERTO");
    expect(statusAfterPayment(100, 40)).toBe("PARCIAL");
    expect(statusAfterPayment(100, 100)).toBe("PAGO");
  });
  it("parcelas fecham no centavo", () => {
    expect(splitInstallments(100, 3)).toEqual([33.34, 33.33, 33.33]);
    expect(splitInstallments(100, 3).reduce((a, b) => a + b, 0)).toBeCloseTo(100, 2);
  });
  it("meses", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2026-12-05", 2)).toBe("2027-02-05");
  });
  it("entrada e saldo do orçamento", () => {
    expect(quoteReceivables(1000, 50, "2026-12-01", "2026-12-15")).toEqual([
      { label: "entrada 50%", amount: 500, dueDate: "2026-12-01" },
      { label: "saldo na entrega", amount: 500, dueDate: "2026-12-15" },
    ]);
    expect(quoteReceivables(1000, 100, "2026-12-01", null)).toHaveLength(1);
  });
  it("fluxo de caixa semanal", () => {
    const w = cashflowWeeks(1000, [
      { type: "RECEBER", dueDate: "2026-12-01", open: 500 }, // vencido: 1ª semana
      { type: "PAGAR", dueDate: "2026-12-24", open: 300 },
    ], "2026-12-15", 2);
    expect(w[0]).toMatchObject({ inflow: 500, outflow: 0, balance: 1500 });
    expect(w[1]).toMatchObject({ inflow: 0, outflow: 300, balance: 1200 });
  });
});

describe("RH", () => {
  it("custo real da hora", () => {
    // R$ 2.200 + 70% de encargos ÷ 220 h = R$ 17
    expect(hourlyCost({ monthlyPay: 2200, chargesPercent: 70, hoursPerMonth: 220 })).toBe(17);
  });
  it("média ponderada pelas horas", () => {
    expect(weightedHourlyCost([{ cost: 20, minutes: 60 }, { cost: 40, minutes: 180 }])).toBe(35);
  });
});
