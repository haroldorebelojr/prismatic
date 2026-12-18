"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PrismMark, Wordmark } from "./logo";

const LINKS = [
  { href: "/#servicos", label: "Serviços" },
  { href: "/#neon", label: "Crie seu neon" },
  { href: "/portfolio", label: "Portfólio" },
  { href: "/#processo", label: "Como fazemos" },
  { href: "/#contato", label: "Contato" },
];

export function SiteHeader({ company }: { company: string }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  return (
    <header className={`fixed inset-x-0 top-0 z-40 transition-all duration-500 ${scrolled || open ? "bg-[#07060b]/75 backdrop-blur-xl" : ""}`}>
      <div className={`mx-auto flex max-w-7xl items-center justify-between px-5 transition-all duration-500 md:px-8 ${scrolled ? "h-16" : "h-20"}`}>
        <Link href="/" className="flex items-center gap-2.5" aria-label={`${company}, início`}>
          <PrismMark />
          <Wordmark company={company} />
        </Link>
        <nav className="hidden items-center gap-1 md:flex" aria-label="Principal">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-full px-3.5 py-2 text-sm text-[var(--paper)]/75 transition hover:bg-white/5 hover:text-[var(--paper)]">
              {l.label}
            </Link>
          ))}
          <Link href="/orcamento" className="btn-glow ml-3 rounded-full px-5 py-2.5 text-sm font-semibold">
            Pedir orçamento
          </Link>
        </nav>
        <button
          className="relative z-50 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 md:hidden"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label={open ? "Fechar menu" : "Abrir menu"}
        >
          <span className={`absolute h-px w-5 bg-current transition ${open ? "rotate-45" : "-translate-y-1"}`} />
          <span className={`absolute h-px w-5 bg-current transition ${open ? "-rotate-45" : "translate-y-1"}`} />
        </button>
      </div>
      <div className={`fixed inset-0 top-0 -z-10 flex flex-col justify-center bg-[#07060b] px-8 transition-all duration-500 md:hidden ${open ? "visible opacity-100" : "invisible opacity-0"}`}>
        {LINKS.map((l, i) => (
          <Link
            key={l.href}
            href={l.href}
            onClick={() => setOpen(false)}
            style={{ transitionDelay: open ? `${80 + i * 50}ms` : "0ms" }}
            className={`font-display border-b border-white/10 py-4 text-4xl font-semibold transition-all duration-500 ${open ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
          >
            {l.label}
          </Link>
        ))}
        <Link href="/orcamento" onClick={() => setOpen(false)} className="btn-glow mt-10 rounded-full px-6 py-4 text-center text-lg font-semibold">
          Pedir orçamento
        </Link>
      </div>
    </header>
  );
}
