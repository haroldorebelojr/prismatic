import { describe, expect, it } from "vitest";
import { leadDetails, leadSummary, missingRequired, siteConfig, slugify, whatsappLink } from "./site";

describe("site", () => {
  it("guarda só respostas válidas do passo a passo", () => {
    const d = leadDetails("NEON", { texto: "  Bom dia ", largura: "90,5", cor: "Rosa", uso: "Lua", fixacao: "", extra: "x" });
    expect(d).toEqual([
      { label: "Frase ou desenho", value: "Bom dia" },
      { label: "Largura aproximada", value: "90,5 cm" },
      { label: "Cor do neon", value: "Rosa" },
    ]);
    expect(leadDetails("NEON", { largura: "-3" })).toEqual([]);
  });
  it("aponta campos obrigatórios vazios", () => {
    expect(missingRequired("NEON", { texto: " " })).toEqual(["Frase ou desenho"]);
    expect(missingRequired("ACRILICO", {})).toEqual([]);
  });
  it("monta o link do WhatsApp com DDI do Brasil", () => {
    expect(whatsappLink("(19) 99888-1234")).toBe("https://wa.me/5519998881234");
    expect(whatsappLink("+55 19 99888-1234", "oi")).toBe("https://wa.me/5519998881234?text=oi");
    expect(whatsappLink("")).toBe("");
  });
  it("endereço amigável", () => {
    expect(slugify("Neon Bom Dia · Cafeteria São João")).toBe("neon-bom-dia-cafeteria-sao-joao");
    expect(slugify("···")).toBe("trabalho");
  });
  it("textos salvos por cima dos padrões", () => {
    const c = siteConfig({ headline: "Outra frase", whatsapp: 3 as unknown as string });
    expect(c.headline).toBe("Outra frase");
    expect(c.whatsapp).toBe("");
  });
  it("resumo do pedido", () => {
    expect(leadSummary({ service: "NEON", details: [{ label: "Cor do neon", value: "Rosa" }], city: "Campinas", deadline: "Sem pressa" })).toBe(
      "Serviço: Neon LED\nCor do neon: Rosa\nCidade: Campinas\nPrazo: Sem pressa",
    );
  });
});
