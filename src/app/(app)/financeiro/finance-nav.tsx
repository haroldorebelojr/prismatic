import Link from "next/link";

const TABS = [
  { key: "resumo", href: "/financeiro", label: "Resumo" },
  { key: "receber", href: "/financeiro/titulos?tipo=RECEBER", label: "A receber" },
  { key: "pagar", href: "/financeiro/titulos?tipo=PAGAR", label: "A pagar" },
  { key: "resultado", href: "/financeiro/resultado", label: "Resultado do mês" },
  { key: "contas", href: "/financeiro/contas", label: "Contas e caixa" },
];

export function FinanceTabs({ active }: { active: string }) {
  return (
    <div className="mb-6 flex flex-wrap gap-1 border-b border-slate-200">
      {TABS.map((t) => (
        <Link key={t.key} href={t.href} className={`-mb-px border-b-2 px-3 py-2 text-sm ${active === t.key ? "border-indigo-600 font-medium text-indigo-700" : "border-transparent text-slate-500 hover:text-slate-800"}`}>
          {t.label}
        </Link>
      ))}
    </div>
  );
}
