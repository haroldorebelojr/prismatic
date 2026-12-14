"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** Ícone "?" que abre uma explicação curta ao clicar (funciona no celular também). */
export function Help({ children, title }: { children: ReactNode; title?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  return (
    <span ref={ref} className="relative ml-1 inline-block align-middle">
      <button
        type="button"
        aria-label={title ? `Ajuda: ${title}` : "Ajuda"}
        aria-expanded={open}
        onClick={(e) => {
          e.preventDefault();
          setOpen((o) => !o);
        }}
        className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-slate-200 text-[10px] font-bold text-slate-600 hover:bg-indigo-600 hover:text-white"
      >
        ?
      </button>
      {open && (
        <span role="tooltip" className="absolute left-0 top-5 z-20 block w-72 rounded-md border border-slate-200 bg-white p-3 text-xs font-normal leading-relaxed text-slate-700 shadow-lg">
          {title && <span className="mb-1 block font-semibold text-slate-900">{title}</span>}
          {children}
        </span>
      )}
    </span>
  );
}
