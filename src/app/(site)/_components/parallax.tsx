"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

/**
 * Paralaxe leve: um único laço de animação para a página inteira, só com transform/opacity.
 * Quem pede "reduzir movimento" no sistema vê tudo parado.
 */

type ScrollOpts = { speed: number; axis: "y" | "x"; fade: boolean; zoom: number; wideOnly: boolean };
type Entry = { wrap: HTMLElement; inner: HTMLElement; o: ScrollOpts };

const scrollItems = new Set<Entry>();
const depthItems = new Set<{ el: HTMLElement; depth: number }>();
const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
let raf = 0;
let listening = false;
let reduced = false;

function frame() {
  raf = 0;
  const vh = window.innerHeight;
  const mobile = window.innerWidth < 768;
  for (const { wrap, inner, o } of scrollItems) {
    const r = wrap.getBoundingClientRect();
    if (r.bottom < -vh || r.top > vh * 2) continue;
    // colunas desencontradas só fazem sentido quando há colunas lado a lado
    if (o.wideOnly && window.innerWidth < 1024) {
      inner.style.transform = "";
      continue;
    }
    const k = mobile ? 0.6 : 1;
    // distância do centro do bloco ao centro da tela
    const off = r.top + r.height / 2 - vh / 2;
    const d = -off * o.speed * k;
    let t = o.axis === "x" ? `translate3d(${d}px,0,0)` : `translate3d(0,${d}px,0)`;
    if (o.zoom) t += ` scale(${1 + o.zoom})`;
    inner.style.transform = t;
    if (o.fade) {
      const p = Math.min(1, Math.max(0, -r.top / (r.height * 0.75)));
      inner.style.opacity = String(1 - p);
    }
  }
  // mouse: segue com atraso para dar peso às camadas
  pointer.x += (pointer.tx - pointer.x) * 0.08;
  pointer.y += (pointer.ty - pointer.y) * 0.08;
  for (const { el, depth } of depthItems) el.style.transform = `translate3d(${pointer.x * depth}px,${pointer.y * depth}px,0)`;
  if (Math.abs(pointer.tx - pointer.x) > 0.001 || Math.abs(pointer.ty - pointer.y) > 0.001) schedule();
}

function schedule() {
  if (!raf) raf = requestAnimationFrame(frame);
}

function listen() {
  if (listening) return;
  listening = true;
  reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule, { passive: true });
  window.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType !== "mouse") return;
      pointer.tx = e.clientX / window.innerWidth - 0.5;
      pointer.ty = e.clientY / window.innerHeight - 0.5;
      schedule();
    },
    { passive: true },
  );
}

/** Move o conteúdo mais devagar (speed > 0) ou mais rápido (speed < 0) que a rolagem. */
export function Parallax({
  children,
  speed = 0.15,
  axis = "y",
  fade = false,
  zoom = 0,
  wideOnly = false,
  className = "",
  innerClassName = "",
  style,
}: {
  children: ReactNode;
  speed?: number;
  axis?: "y" | "x";
  fade?: boolean;
  /** aumenta um pouco o conteúdo para a borda não aparecer quando ele se mexe dentro de uma moldura */
  zoom?: number;
  /** só em telas largas (ex.: colunas de cartões em velocidades diferentes) */
  wideOnly?: boolean;
  className?: string;
  innerClassName?: string;
  style?: CSSProperties;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  useEffect(() => {
    listen();
    if (reduced || !wrap.current || !inner.current) return;
    const entry: Entry = { wrap: wrap.current, inner: inner.current, o: { speed, axis, fade, zoom, wideOnly } };
    scrollItems.add(entry);
    schedule();
    return () => {
      scrollItems.delete(entry);
    };
  }, [speed, axis, fade, zoom, wideOnly]);
  return (
    <div ref={wrap} className={className} style={style}>
      <div ref={inner} className={`will-change-transform ${innerClassName}`}>
        {children}
      </div>
    </div>
  );
}

/** Camada que se desloca com o mouse; depth em px (negativo = vai para o lado oposto). */
export function Depth({ children, depth, className = "", style }: { children?: ReactNode; depth: number; className?: string; style?: CSSProperties }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    listen();
    if (reduced || !el.current) return;
    const item = { el: el.current, depth };
    depthItems.add(item);
    return () => {
      depthItems.delete(item);
    };
  }, [depth]);
  return (
    <div ref={el} className={`will-change-transform ${className}`} style={style}>
      {children}
    </div>
  );
}
