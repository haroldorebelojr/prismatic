/** Itens do menu lateral. Cada usuário pode mudar a ordem e esconder os que não usa. */
export const NAV_LINKS = [
  { href: "/", label: "Painel" },
  { href: "/assistente", label: "Assistente IA" },
  { href: "/orcamentos", label: "Orçamentos" },
  { href: "/producao", label: "Produção" },
  { href: "/estoque", label: "Estoque" },
  { href: "/compras", label: "Compras" },
  { href: "/entregas", label: "Entregas" },
  { href: "/financeiro", label: "Financeiro" },
  { href: "/rh", label: "Equipe" },
  { href: "/clientes", label: "Clientes" },
  { href: "/parceiros", label: "Parceiros" },
  { href: "/fornecedores", label: "Fornecedores" },
  { href: "/insumos", label: "Insumos" },
  { href: "/produtos", label: "Produtos" },
  { href: "/configuracoes", label: "Configurações" },
] as const;

export type NavLink = (typeof NAV_LINKS)[number];
const KNOWN = new Set<string>(NAV_LINKS.map((l) => l.href));

/** Ordem salva do usuário; itens novos do sistema entram no fim; Configurações nunca some. */
export function arrangeNav(order: string[] | null | undefined, hidden: string[] | null | undefined) {
  const saved = (order ?? []).filter((h) => KNOWN.has(h));
  const rest = NAV_LINKS.map((l) => l.href).filter((h) => !saved.includes(h));
  const byHref = new Map<string, NavLink>(NAV_LINKS.map((l) => [l.href, l]));
  const hide = new Set((hidden ?? []).filter((h) => KNOWN.has(h) && h !== "/configuracoes"));
  return [...new Set([...saved, ...rest])].map((h) => ({ ...byHref.get(h)!, hidden: hide.has(h) }));
}

export function cleanNavPrefs(order: unknown, hidden: unknown) {
  const list = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string" && KNOWN.has(x)))] : []);
  return { order: list(order), hidden: list(hidden).filter((h) => h !== "/configuracoes") };
}
