"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useTransition } from "react";
import { resetNav, saveNav } from "./nav-actions";

type Item = { href: string; label: string; hidden: boolean };

export function Nav({ items }: { items: Item[] }) {
  const path = usePathname();
  const [editing, setEditing] = useState(false);
  const [list, setList] = useState(items);
  const [drag, setDrag] = useState<number | null>(null);
  const [pending, start] = useTransition();

  const move = (from: number, to: number) => {
    if (to < 0 || to >= list.length || from === to) return;
    const next = [...list];
    const [it] = next.splice(from, 1);
    next.splice(to, 0, it);
    setList(next);
  };
  const toggle = (i: number) => setList(list.map((it, k) => (k === i ? { ...it, hidden: !it.hidden } : it)));
  const save = () =>
    start(async () => {
      await saveNav(list.map((l) => l.href), list.filter((l) => l.hidden).map((l) => l.href));
      setEditing(false);
    });

  if (!editing) {
    return (
      <div>
        <nav className="flex gap-1 overflow-x-auto md:flex-col">
          {items.filter((l) => !l.hidden).map((l) => {
            const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`whitespace-nowrap rounded-md px-3 py-2 text-sm ${active ? "bg-indigo-600 text-white" : "text-slate-300 hover:bg-slate-800 hover:text-white"}`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
        <button type="button" onClick={() => { setList(items); setEditing(true); }} className="mt-2 hidden px-3 text-xs text-slate-500 hover:text-slate-200 md:block">
          ✎ Organizar menu
        </button>
      </div>
    );
  }

  return (
    <div className="text-sm">
      <p className="mb-2 px-1 text-xs text-slate-400">Arraste para mudar a ordem. O olho mostra ou esconde.</p>
      <ul className="space-y-1">
        {list.map((l, i) => (
          <li
            key={l.href}
            draggable
            onDragStart={() => setDrag(i)}
            onDragOver={(e) => { e.preventDefault(); if (drag !== null && drag !== i) { move(drag, i); setDrag(i); } }}
            onDragEnd={() => setDrag(null)}
            className={`flex cursor-grab items-center gap-1 rounded-md border px-2 py-1.5 ${drag === i ? "border-indigo-400 bg-slate-800" : "border-slate-700"} ${l.hidden ? "opacity-40" : ""}`}
          >
            <span className="text-slate-500" aria-hidden>⠿</span>
            <span className="flex-1 truncate">{l.label}</span>
            <button type="button" title="Subir" aria-label={`Subir ${l.label}`} onClick={() => move(i, i - 1)} className="px-1 text-slate-400 hover:text-white">↑</button>
            <button type="button" title="Descer" aria-label={`Descer ${l.label}`} onClick={() => move(i, i + 1)} className="px-1 text-slate-400 hover:text-white">↓</button>
            {l.href !== "/configuracoes" && (
              <button type="button" title={l.hidden ? "Mostrar" : "Esconder"} aria-label={`${l.hidden ? "Mostrar" : "Esconder"} ${l.label}`} onClick={() => toggle(i)} className="px-1 text-slate-400 hover:text-white">
                {l.hidden ? "◌" : "👁"}
              </button>
            )}
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={save} disabled={pending} className="rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500">{pending ? "Salvando..." : "Salvar"}</button>
        <button type="button" onClick={() => setEditing(false)} className="rounded-md px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800">Cancelar</button>
        <button type="button" onClick={() => start(async () => { await resetNav(); setEditing(false); })} className="rounded-md px-3 py-1.5 text-xs text-slate-500 hover:text-slate-200">Voltar ao padrão</button>
      </div>
    </div>
  );
}
