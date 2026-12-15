"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Help } from "./help";

/** Campo numérico controlado, com rótulo e dica. */
export function Num({
  label, value, onChange, hint, step = "any", suffix, help,
}: { label: string; value: number; onChange: (n: number) => void; hint?: string; step?: string; suffix?: string; help?: ReactNode }) {
  return (
    <label className="block">
      <span className="label">
        {label}
        {help && <Help title={label}>{help}</Help>}
      </span>
      <div className="flex items-center gap-2">
        <input type="number" min={0} step={step} value={Number.isFinite(value) ? value : 0} onChange={(e) => onChange(Number(e.target.value))} className="input" />
        {suffix && <span className="whitespace-nowrap text-xs text-slate-500">{suffix}</span>}
      </div>
      {hint && <span className="mt-1 block text-xs text-slate-400">{hint}</span>}
    </label>
  );
}

/** Tabela editável de linhas (fontes, posições, equipamentos...). */
export function RowsEditor<T>({
  rows, columns, onChange, newRow, addLabel,
}: {
  rows: T[];
  columns: { label: string; render: (row: T, set: (patch: Partial<T>) => void) => ReactNode; className?: string }[];
  onChange: (rows: T[]) => void;
  newRow: () => T;
  addLabel: string;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="table">
        <thead><tr>{columns.map((c) => <th key={c.label} className={c.className}>{c.label}</th>)}<th /></tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {columns.map((c) => (
                <td key={c.label} className={c.className}>
                  {c.render(r, (patch) => onChange(rows.map((x, j) => (j === i ? { ...x, ...patch } : x))))}
                </td>
              ))}
              <td className="w-8"><button type="button" className="text-rose-700" aria-label="Remover" onClick={() => onChange(rows.filter((_, j) => j !== i))}>✕</button></td>
            </tr>
          ))}
        </tbody>
      </table>
      <button type="button" className="btn-secondary mt-2" onClick={() => onChange([...rows, newRow()])}>{addLabel}</button>
    </div>
  );
}

export const cellText = (value: string, onChange: (v: string) => void) => (
  <input value={value} onChange={(e) => onChange(e.target.value)} className="input" />
);
export const cellNum = (value: number, onChange: (v: number) => void) => (
  <input type="number" min={0} step="any" value={Number.isFinite(value) ? value : 0} onChange={(e) => onChange(Number(e.target.value))} className="input w-28" />
);

export function SettingsTabs({ active }: { active: "geral" | "letra" | "instalacao" | "ia" | "usuarios" }) {
  const tabs = [
    { key: "geral", href: "/configuracoes", label: "Geral" },
    { key: "letra", href: "/configuracoes/letra-caixa", label: "Letra caixa" },
    { key: "instalacao", href: "/configuracoes/instalacao", label: "Instalação" },
    { key: "ia", href: "/configuracoes/ia", label: "Agentes de IA" },
    { key: "usuarios", href: "/configuracoes/usuarios", label: "Usuários" },
  ];
  return (
    <div className="mb-6 flex gap-1 border-b border-slate-200">
      {tabs.map((t) => (
        <Link key={t.key} href={t.href} className={`-mb-px border-b-2 px-4 py-2 text-sm ${active === t.key ? "border-indigo-600 font-medium text-indigo-700" : "border-transparent text-slate-500 hover:text-slate-800"}`}>
          {t.label}
        </Link>
      ))}
    </div>
  );
}
