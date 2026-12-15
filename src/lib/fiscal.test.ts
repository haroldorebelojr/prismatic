import { describe, expect, it } from "vitest";
import { customerFiscalGaps, formatNcm, productFiscalGaps, validDocument } from "./fiscal";

describe("fiscal", () => {
  it("valida CPF e CNPJ", () => {
    expect(validDocument("529.982.247-25")).toBe(true);
    expect(validDocument("529.982.247-24")).toBe(false);
    expect(validDocument("11.222.333/0001-81")).toBe(true);
    expect(validDocument("11.222.333/0001-80")).toBe(false);
    expect(validDocument("111.111.111-11")).toBe(false);
  });
  it("formata NCM", () => {
    expect(formatNcm("94056100")).toBe("9405.61.00");
    expect(formatNcm("")).toBeNull();
  });
  it("aponta o que falta", () => {
    expect(customerFiscalGaps({ document: "52998224725", address: "Rua A", city: "X", state: "SP", zipCode: "13000-000" })).toEqual([]);
    expect(customerFiscalGaps({ document: null, address: null, city: null, state: null, zipCode: null })).toHaveLength(5);
    expect(productFiscalGaps({ ncm: null, cfop: null, serviceCode: "24.01" })).toEqual([]);
    expect(productFiscalGaps({ ncm: "9405.61.00", cfop: null, serviceCode: null })).toEqual(["CFOP"]);
  });
});
