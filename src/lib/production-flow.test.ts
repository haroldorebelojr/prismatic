import { describe, expect, it } from "vitest";
import { neighborStages } from "./production-flow";

describe("etapas da produção", () => {
  it("avança e volta uma etapa", () => {
    expect(neighborStages("ACABAMENTO", false)).toEqual({ prev: "PRODUCAO", next: "PRONTO" });
  });
  it("primeira não volta e última não avança", () => {
    expect(neighborStages("AGUARDANDO", true).prev).toBeUndefined();
    expect(neighborStages("ENTREGUE", true).next).toBeUndefined();
  });
  it("pula instalação quando a ordem não tem", () => {
    expect(neighborStages("PRONTO", false).next).toBe("ENTREGUE");
    expect(neighborStages("ENTREGUE", false).prev).toBe("PRONTO");
    expect(neighborStages("ENTREGUE", true).prev).toBe("INSTALACAO");
    expect(neighborStages("INSTALACAO", false)).toEqual({ prev: "PRONTO", next: "ENTREGUE" });
  });
  it("cancelada fica fora do fluxo", () => {
    expect(neighborStages("CANCELADO", true)).toEqual({});
  });
});
