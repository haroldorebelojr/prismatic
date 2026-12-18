"use client";

import { useEffect, useRef, useState } from "react";

const BANDS = ["#ff2e6e", "#ff7a1a", "#ffd21a", "#5dff6a", "#22d3ff", "#4d6bff", "#a35bff"];

type Frame = { w: number; h: number; px: number; py: number };

/**
 * Um feixe de luz branca atravessa um prisma de acrílico e sai como espectro.
 * O mouse (ou o dedo) muda o ângulo de entrada; parado, o feixe balança sozinho.
 */
export function PrismHero() {
  const box = useRef<HTMLDivElement>(null);
  const [f, setF] = useState<Frame>({ w: 0, h: 0, px: 0.5, py: 0.5 });

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const target = { x: 0.5, y: 0.45 };
    const cur = { x: 0.5, y: 0.45 };
    let lastMove = 0;
    let raf = 0;
    let size = { w: el.clientWidth, h: el.clientHeight };
    const ro = new ResizeObserver(() => {
      size = { w: el.clientWidth, h: el.clientHeight };
      if (reduce) setF({ ...size, px: cur.x, py: cur.y });
    });
    ro.observe(el);
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      if (e.clientY > r.bottom + 200) return;
      target.x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      target.y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      lastMove = performance.now();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    const tick = (t: number) => {
      if (t - lastMove > 2500) {
        target.y = 0.45 + Math.sin(t / 2300) * 0.22;
        target.x = 0.5 + Math.cos(t / 3100) * 0.2;
      }
      cur.x += (target.x - cur.x) * 0.06;
      cur.y += (target.y - cur.y) * 0.06;
      setF({ ...size, px: cur.x, py: cur.y });
      raf = requestAnimationFrame(tick);
    };
    if (reduce) setF({ ...size, px: cur.x, py: cur.y });
    else raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <div ref={box} className="pointer-events-none absolute inset-0" aria-hidden>
      {f.w > 0 && <PrismSvg {...f} />}
    </div>
  );
}

function PrismSvg({ w, h, px, py }: Frame) {
  const wide = w >= 900;
  const s = Math.min(wide ? w * 0.19 : w * 0.36, h * 0.36, 300);
  const cx = wide ? w * 0.72 : w * 0.6;
  const cy = wide ? h * 0.48 : h * 0.27;
  const A = { x: cx, y: cy - s * 0.95 };
  const L = { x: cx - s, y: cy + s * 0.75 };
  const R = { x: cx + s, y: cy + s * 0.75 };
  const lerp = (a: { x: number; y: number }, b: { x: number; y: number }, t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

  const t = 0.38 + py * 0.34;
  const E = lerp(A, L, t);
  const X = lerp(A, R, Math.min(0.85, t + 0.08));
  const srcY = cy - s * 0.2 + (py - 0.5) * s * 1.6 + (px - 0.5) * s * 0.4;
  const O = { x: -40, y: srcY };

  const inAng = Math.atan2(E.y - O.y, E.x - O.x);
  const base = -0.12 + inAng * 0.5 + (px - 0.5) * 0.18;
  const spread = 0.075 + px * 0.03;
  const far = Math.hypot(w, h) * 1.2;
  const ray = (a: number) => ({ x: X.x + Math.cos(a) * far, y: X.y + Math.sin(a) * far });
  const wedges = BANDS.map((c, i) => {
    const p1 = ray(base + i * spread);
    const p2 = ray(base + (i + 1) * spread);
    return { c, d: `M${X.x},${X.y} L${p1.x},${p1.y} L${p2.x},${p2.y} Z` };
  });
  const beamW = Math.max(2, s * 0.018);

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="absolute inset-0">
      <defs>
        <filter id="ph-blur" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={s * 0.045} />
        </filter>
        <filter id="ph-soft" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={s * 0.012} />
        </filter>
        <linearGradient id="ph-glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".16" />
          <stop offset=".5" stopColor="#fff" stopOpacity=".03" />
          <stop offset="1" stopColor="#9b6bff" stopOpacity=".1" />
        </linearGradient>
        <linearGradient id="ph-beam" gradientUnits="userSpaceOnUse" x1={O.x} y1={O.y} x2={E.x} y2={E.y}>
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset={wide ? ".55" : ".2"} stopColor="#fff" stopOpacity="0" />
          <stop offset=".85" stopColor="#fff" stopOpacity=".7" />
          <stop offset="1" stopColor="#fff" stopOpacity="1" />
        </linearGradient>
        <radialGradient id="ph-halo">
          <stop offset="0" stopColor="#fff" stopOpacity=".5" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* espectro: camada larga e borrada + camada nítida */}
      <g style={{ mixBlendMode: "screen" }} filter="url(#ph-blur)" opacity=".85">
        {wedges.map((x) => <path key={x.c} d={x.d} fill={x.c} />)}
      </g>
      <g style={{ mixBlendMode: "screen" }} filter="url(#ph-soft)" opacity=".55">
        {wedges.map((x) => <path key={x.c} d={x.d} fill={x.c} />)}
      </g>

      {/* feixe branco de entrada */}
      <line x1={O.x} y1={O.y} x2={E.x} y2={E.y} stroke="url(#ph-beam)" strokeWidth={beamW * 5} opacity=".25" filter="url(#ph-soft)" />
      <line x1={O.x} y1={O.y} x2={E.x} y2={E.y} stroke="url(#ph-beam)" strokeWidth={beamW} strokeLinecap="round" />
      {/* luz dentro do acrílico */}
      <path d={`M${E.x},${E.y - beamW} L${X.x},${X.y - s * 0.05} L${X.x},${X.y + s * 0.05} L${E.x},${E.y + beamW} Z`} fill="#fff" opacity=".18" filter="url(#ph-soft)" />

      {/* prisma */}
      <path d={`M${A.x},${A.y} L${R.x},${R.y} L${L.x},${L.y} Z`} fill="url(#ph-glass)" stroke="#fff" strokeOpacity=".55" strokeWidth="1.2" strokeLinejoin="round" />
      <path d={`M${A.x},${A.y + s * 0.12} L${L.x + s * 0.12},${L.y - s * 0.05}`} stroke="#fff" strokeOpacity=".22" strokeWidth="1" />
      <path d={`M${L.x + s * 0.1},${L.y - 3} L${R.x - s * 0.1},${R.y - 3}`} stroke="#fff" strokeOpacity=".15" strokeWidth="1" />

      <circle cx={E.x} cy={E.y} r={s * 0.08} fill="url(#ph-halo)" />
      <circle cx={X.x} cy={X.y} r={s * 0.14} fill="url(#ph-halo)" />
    </svg>
  );
}
