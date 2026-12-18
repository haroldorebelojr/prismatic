"use client";

import { useState, type ReactNode } from "react";

/** Filtro por categoria sobre cartões já renderizados no servidor. */
export function PortfolioBrowser({ cats, items }: { cats: { key: string; label: string; count: number }[]; items: { category: string; node: ReactNode }[] }) {
  const [cat, setCat] = useState("TODOS");
  const shown = items.filter((i) => cat === "TODOS" || i.category === cat);
  return (
    <>
      <div className="flex flex-wrap gap-2" role="tablist">
        {[{ key: "TODOS", label: "Todos", count: items.length }, ...cats].map((c) => (
          <button
            key={c.key}
            role="tab"
            aria-selected={cat === c.key}
            onClick={() => setCat(c.key)}
            className={`rounded-full border px-4 py-2 text-sm transition ${cat === c.key ? "border-white bg-white text-black" : "border-white/15 text-white/70 hover:border-white/40"}`}
          >
            {c.label} <span className="ml-1 opacity-50">{c.count}</span>
          </button>
        ))}
      </div>
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((i, n) => (
          <div key={n} className="animate-[fadein_.6s_ease_both]" style={{ animationDelay: `${(n % 6) * 50}ms` }}>
            {i.node}
          </div>
        ))}
      </div>
    </>
  );
}
