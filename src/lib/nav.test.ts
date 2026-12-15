import { describe, expect, it } from "vitest";
import { arrangeNav, cleanNavPrefs, NAV_LINKS } from "./nav";

describe("menu do usuário", () => {
  it("sem preferência, usa a ordem padrão", () => {
    expect(arrangeNav(null, null).map((l) => l.href)).toEqual(NAV_LINKS.map((l) => l.href));
  });
  it("respeita a ordem salva e põe itens novos no fim", () => {
    const r = arrangeNav(["/financeiro", "/", "/nao-existe"], ["/rh", "/configuracoes"]);
    expect(r.slice(0, 2).map((l) => l.href)).toEqual(["/financeiro", "/"]);
    expect(r).toHaveLength(NAV_LINKS.length);
    expect(r.find((l) => l.href === "/rh")?.hidden).toBe(true);
    expect(r.find((l) => l.href === "/configuracoes")?.hidden).toBe(false);
  });
  it("limpa o que vem do navegador", () => {
    expect(cleanNavPrefs(["/", "/", 3, "/x"], "lixo")).toEqual({ order: ["/"], hidden: [] });
  });
});
