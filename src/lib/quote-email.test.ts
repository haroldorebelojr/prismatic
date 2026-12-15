import { describe, expect, it } from "vitest";
import { fillTemplate, gmailComposeUrl, greetingName, textToHtml, validEmail } from "./quote-email";

const vars = { cliente: "Ana", numero: 1001, titulo: "Neon", total: "R$ 10,00", validade: "20/12/2026", prazo: "5 dias úteis", link: "https://x.com/o/abc", empresa: "Prismatic" };

describe("e-mail do orçamento", () => {
  it("troca os campos e mantém os desconhecidos", () => {
    expect(fillTemplate("Olá {cliente}, orçamento {numero} de {total} {outro}", vars)).toBe("Olá Ana, orçamento 1001 de R$ 10,00 {outro}");
  });
  it("cumprimenta pelo primeiro nome do contato", () => {
    expect(greetingName("Academia Força Total", "Ricardo Alves")).toBe("Ricardo");
    expect(greetingName("Marina Souza")).toBe("Marina");
    expect(greetingName("Padaria Pão Bom LTDA")).toBe("Padaria Pão Bom LTDA");
  });
  it("valida e-mail", () => {
    expect(validEmail("a@b.com")).toBe(true);
    expect(validEmail("a@b")).toBe(false);
  });
  it("gera HTML com botão no link e escapa o texto", () => {
    const html = textToHtml("Oi <b>\r\n\r\nVeja:\r\nhttps://x.com/o/abc", "https://x.com/o/abc");
    expect(html).toContain("&lt;b&gt;");
    expect(html).toContain("Ver e aprovar o orçamento");
    expect(html.match(/<p>/g)?.length).toBe(2);
  });
  it("abre o rascunho no Gmail", () => {
    expect(gmailComposeUrl("a@b.com", "Assunto", "Corpo")).toContain("view=cm");
  });
});
