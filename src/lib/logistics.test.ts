import { describe, expect, it } from "vitest";
import { customerAddress, mapsRouteUrl, mapsSearchUrl, whatsappUrl } from "./logistics";
import { laborCost, payrollDueDate } from "./finance";

describe("logística", () => {
  it("monta link de busca", () => {
    expect(mapsSearchUrl("Rua A, 10")).toBe("https://www.google.com/maps/search/?api=1&query=Rua%20A%2C%2010");
  });
  it("monta rota com paradas", () => {
    const u = new URL(mapsRouteUrl("Oficina", ["A", "B", "C"])!);
    expect(u.searchParams.get("origin")).toBe("Oficina");
    expect(u.searchParams.get("destination")).toBe("C");
    expect(u.searchParams.get("waypoints")).toBe("A|B");
    expect(mapsRouteUrl(null, [" "])).toBeNull();
  });
  it("whatsapp com DDI", () => {
    expect(whatsappUrl("(11) 98888-7777", "oi")).toBe("https://wa.me/5511988887777?text=oi");
    expect(whatsappUrl("", "oi")).toBeNull();
  });
  it("endereço do cliente", () => {
    expect(customerAddress({ address: "Rua A, 10", city: "Campinas", state: "SP" })).toBe("Rua A, 10, Campinas - SP");
  });
});

describe("RH", () => {
  it("vencimento da folha no mês seguinte", () => {
    expect(payrollDueDate("2026-12", 5)).toBe("2027-01-05");
    expect(payrollDueDate("2026-01", 31)).toBe("2026-02-28");
  });
  it("custo das horas", () => {
    expect(laborCost([{ minutes: 90, hourly: 20 }, { minutes: 30, hourly: 40 }])).toBe(50);
  });
});
