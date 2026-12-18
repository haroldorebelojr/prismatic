/**
 * Perfis:
 *  ADMIN    = Gestor: vê e faz tudo.
 *  VENDAS   = Operador de orçamento: só orçamentos (os seus) e clientes; não vê custo nem margem,
 *             desconto limitado, não cancela pedido aprovado nem exclui orçamento.
 *  PRODUCAO = Produção: ordens, estoque, insumos e entregas; não vê financeiro nem preços de venda.
 */
export type Role = "ADMIN" | "VENDAS" | "PRODUCAO";

const AREAS: Record<Exclude<Role, "ADMIN">, string[]> = {
  VENDAS: ["/orcamentos", "/clientes"],
  PRODUCAO: ["/producao", "/estoque", "/insumos", "/entregas"],
};

/** Página inicial de cada perfil. */
export const HOME: Record<Role, string> = { ADMIN: "/painel", VENDAS: "/orcamentos", PRODUCAO: "/producao" };

const under = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`);

export function canAccess(role: Role, path: string) {
  if (role === "ADMIN") return true;
  // as rotas comuns (login, anexos, link público) não passam por aqui
  return AREAS[role].some((p) => under(path, p));
}

export const isManager = (role: Role) => role === "ADMIN";
/** Quem pode ver custo, margem e resultado dos orçamentos. */
export const seesCosts = (role: Role) => role === "ADMIN";

/** Operador vê e mexe só nos orçamentos que ele criou. */
export const canSeeQuote = (u: { id: number; role: Role }, q: { createdById: number | null }) => u.role !== "VENDAS" || q.createdById === u.id;

/** Desconto máximo do operador, em % do subtotal. */
export function discountAllowed(role: Role, subtotal: number, discount: number, maxPercent: number) {
  if (role === "ADMIN") return true;
  return discount <= (subtotal * maxPercent) / 100 + 0.005;
}

/** Páginas do site institucional: abertas a qualquer visitante ("/orcamentos" é do sistema). */
export function isPublicSitePath(path: string) {
  return path === "/" || /^\/(portfolio|orcamento)(\/|$)/.test(path) || path.startsWith("/api/site/publico/");
}
