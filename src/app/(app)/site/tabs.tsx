"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/site", label: "Pedidos do site", match: (p: string) => p === "/site" || p.startsWith("/site/pedidos") },
  { href: "/site/portfolio", label: "Portfólio", match: (p: string) => p.startsWith("/site/portfolio") },
  { href: "/site/textos", label: "Textos e contatos", match: (p: string) => p.startsWith("/site/textos") },
];

export function SiteTabs({ newLeads }: { newLeads: number }) {
  const path = usePathname();
  return (
    <div className="mb-6 flex flex-wrap items-center gap-1 border-b border-slate-200">
      {TABS.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${t.match(path) ? "border-indigo-600 text-indigo-700" : "border-transparent text-slate-500 hover:text-slate-800"}`}
        >
          {t.label}
          {t.href === "/site" && newLeads > 0 && <span className="ml-2 rounded-full bg-fuchsia-600 px-1.5 py-0.5 text-[10px] text-white">{newLeads}</span>}
        </Link>
      ))}
      <a href="/" target="_blank" className="ml-auto px-2 py-2 text-sm text-indigo-700 hover:underline">
        Abrir o site ↗
      </a>
    </div>
  );
}
