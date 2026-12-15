"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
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
];

export function Nav() {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto md:flex-col">
      {LINKS.map((l) => {
        const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`whitespace-nowrap rounded-md px-3 py-2 text-sm ${
              active ? "bg-indigo-600 text-white" : "text-slate-300 hover:bg-slate-800 hover:text-white"
            }`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
