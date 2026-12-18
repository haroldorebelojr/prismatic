"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

export const NEON_COLORS = [
  { name: "Rosa", hex: "#ff3d9a" },
  { name: "Azul gelo", hex: "#38d9ff" },
  { name: "Branco quente", hex: "#ffd9a0" },
  { name: "Verde", hex: "#5dff6a" },
  { name: "Amarelo", hex: "#ffd21a" },
  { name: "Vermelho", hex: "#ff2e3e" },
  { name: "Roxo", hex: "#a35bff" },
];
const FONTS = [
  { key: "script", name: "Cursiva", css: "var(--font-neon-script)", scale: 1.15 },
  { key: "tube", name: "Tubo", css: "var(--font-neon-tube)", scale: 0.95 },
  { key: "round", name: "Redonda", css: "var(--font-neon-round)", scale: 0.9 },
  { key: "retro", name: "Retrô", css: "var(--font-neon-retro)", scale: 0.7 },
];
const WALLS = [
  { key: "wall-brick", name: "Tijolo" },
  { key: "wall-concrete", name: "Concreto" },
  { key: "wall-wood", name: "Madeira" },
];

/** Simulador: o visitante escreve a frase, escolhe cor, letra e parede, e leva o desenho para o pedido. */
export function NeonStudio() {
  const [text, setText] = useState("Brilhe aqui");
  const [color, setColor] = useState(NEON_COLORS[0]);
  const [font, setFont] = useState(FONTS[0]);
  const [wall, setWall] = useState(WALLS[0]);
  const [on, setOn] = useState(true);
  const [flick, setFlick] = useState(0);
  const [width, setWidth] = useState(80);
  const [boxW, setBoxW] = useState(600);
  const [ratio, setRatio] = useState(0.3);
  const stage = useRef<HTMLDivElement>(null);
  const sign = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBoxW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const lines = useMemo(() => (text.trim() ? text : " ").split("\n").slice(0, 2), [text]);
  const longest = Math.max(4, ...lines.map((l) => l.length));
  const fontSize = Math.min(140, ((boxW * 0.82) / longest) * 1.9 * font.scale);

  useEffect(() => {
    const el = sign.current;
    if (el && el.offsetWidth) setRatio(el.offsetHeight / el.offsetWidth);
  }, [text, font, fontSize]);

  const toggle = () => {
    setOn((v) => !v);
    if (!on) setFlick((n) => n + 1);
  };
  const pickColor = (c: (typeof NEON_COLORS)[number]) => {
    setColor(c);
    setFlick((n) => n + 1);
  };

  const height = Math.max(10, Math.round(width * ratio * 0.8));
  const href = `/orcamento?${new URLSearchParams({ servico: "NEON", texto: text.trim().replace(/\n/g, " / "), cor: color.name, largura: String(width), fonte: font.name, origem: "neon" })}`;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div
        ref={stage}
        className={`${wall.key} relative flex min-h-[340px] items-center justify-center overflow-hidden rounded-3xl border border-white/10 sm:min-h-[440px] lg:col-span-8`}
        style={{ "--neon": color.hex } as React.CSSProperties}
      >
        {/* luz na parede */}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{ background: `radial-gradient(ellipse 55% 45% at 50% 50%, ${color.hex}55, transparent 70%)`, opacity: on ? 1 : 0 }}
        />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.65))]" />
        <div
          key={flick}
          ref={sign}
          className={`relative px-6 text-center leading-[1.05] whitespace-pre ${on ? "neon-text neon-hum neon-flicker" : "neon-off"}`}
          style={{ fontFamily: font.css, fontSize }}
        >
          {lines.join("\n")}
        </div>
        <div className="absolute top-4 left-4 rounded-full bg-black/50 px-3 py-1 text-xs text-white/70 backdrop-blur">
          ≈ {width} × {height} cm
        </div>
        <button
          onClick={toggle}
          className="absolute top-4 right-4 flex items-center gap-2 rounded-full bg-black/50 py-1 pr-3 pl-1 text-xs text-white/80 backdrop-blur transition hover:bg-black/70"
          aria-pressed={on}
        >
          <span className={`relative h-5 w-9 rounded-full transition ${on ? "bg-[var(--neon)]" : "bg-white/20"}`}>
            <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${on ? "left-[18px]" : "left-0.5"}`} />
          </span>
          {on ? "Ligado" : "Desligado"}
        </button>
      </div>

      <div className="space-y-6 lg:col-span-4">
        <div>
          <label htmlFor="neon-text" className="text-xs font-semibold tracking-[0.2em] text-[var(--muted)] uppercase">
            Sua frase
          </label>
          <textarea
            id="neon-text"
            value={text}
            maxLength={40}
            rows={2}
            onChange={(e) => setText(e.target.value.split("\n").slice(0, 2).join("\n"))}
            className="mt-2 w-full resize-none rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-lg text-white outline-none transition placeholder:text-white/30 focus:border-white/40"
            placeholder="Escreva aqui"
          />
          <p className="mt-1 text-xs text-[var(--muted)]">Até duas linhas. Logos e desenhos também: mande o arquivo no pedido.</p>
        </div>

        <fieldset>
          <legend className="text-xs font-semibold tracking-[0.2em] text-[var(--muted)] uppercase">Cor</legend>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {NEON_COLORS.map((c) => (
              <button
                key={c.name}
                onClick={() => pickColor(c)}
                title={c.name}
                aria-label={c.name}
                aria-pressed={color.name === c.name}
                className={`h-9 w-9 rounded-full transition ${color.name === c.name ? "scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#07060b]" : "hover:scale-110"}`}
                style={{ background: c.hex, boxShadow: `0 0 18px ${c.hex}aa` }}
              />
            ))}
          </div>
          <p className="mt-2 text-sm text-white/70">{color.name}</p>
        </fieldset>

        <fieldset>
          <legend className="text-xs font-semibold tracking-[0.2em] text-[var(--muted)] uppercase">Letra</legend>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {FONTS.map((f) => (
              <button
                key={f.key}
                onClick={() => setFont(f)}
                aria-pressed={font.key === f.key}
                className={`rounded-xl border px-3 py-2.5 text-lg transition ${font.key === f.key ? "border-white bg-white/10 text-white" : "border-white/10 text-white/60 hover:border-white/30"}`}
                style={{ fontFamily: f.css }}
              >
                {f.name}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="grid grid-cols-2 gap-4">
          <fieldset>
            <legend className="text-xs font-semibold tracking-[0.2em] text-[var(--muted)] uppercase">Parede</legend>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {WALLS.map((w) => (
                <button
                  key={w.key}
                  onClick={() => setWall(w)}
                  aria-pressed={wall.key === w.key}
                  className={`rounded-full border px-3 py-1 text-xs transition ${wall.key === w.key ? "border-white bg-white text-black" : "border-white/15 text-white/70 hover:border-white/40"}`}
                >
                  {w.name}
                </button>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="neon-w" className="text-xs font-semibold tracking-[0.2em] text-[var(--muted)] uppercase">
              Largura
            </label>
            <input id="neon-w" type="range" min={40} max={250} step={5} value={width} onChange={(e) => setWidth(Number(e.target.value))} className="mt-4 w-full accent-[#ff3d9a]" />
            <div className="text-sm text-white/70">{width} cm</div>
          </div>
        </div>

        <Link href={href} className="btn-glow flex w-full items-center justify-center gap-2 rounded-full px-6 py-4 text-base font-semibold">
          Quero esse neon
          <span aria-hidden>→</span>
        </Link>
      </div>
    </div>
  );
}
