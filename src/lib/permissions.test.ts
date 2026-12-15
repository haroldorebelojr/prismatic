import { describe, expect, it } from "vitest";
import { canAccess, canSeeQuote, discountAllowed } from "./permissions";

describe("permissões", () => {
  it("gestor entra em tudo", () => {
    expect(canAccess("ADMIN", "/financeiro")).toBe(true);
  });
  it("operador só em orçamentos e clientes", () => {
    expect(canAccess("VENDAS", "/orcamentos/3/editar")).toBe(true);
    expect(canAccess("VENDAS", "/clientes")).toBe(true);
    expect(canAccess("VENDAS", "/financeiro")).toBe(false);
    expect(canAccess("VENDAS", "/")).toBe(false);
    expect(canAccess("VENDAS", "/orcamentosx")).toBe(false);
  });
  it("produção não vê orçamentos", () => {
    expect(canAccess("PRODUCAO", "/producao/1")).toBe(true);
    expect(canAccess("PRODUCAO", "/orcamentos")).toBe(false);
  });
  it("operador só vê os próprios orçamentos", () => {
    expect(canSeeQuote({ id: 2, role: "VENDAS" }, { createdById: 2 })).toBe(true);
    expect(canSeeQuote({ id: 2, role: "VENDAS" }, { createdById: 1 })).toBe(false);
    expect(canSeeQuote({ id: 1, role: "ADMIN" }, { createdById: 2 })).toBe(true);
  });
  it("limite de desconto do operador", () => {
    expect(discountAllowed("VENDAS", 1000, 100, 10)).toBe(true);
    expect(discountAllowed("VENDAS", 1000, 101, 10)).toBe(false);
    expect(discountAllowed("ADMIN", 1000, 500, 10)).toBe(true);
  });
});
