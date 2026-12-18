import { Depth, Parallax } from "./parallax";

/** Lascas de acrílico e pontos de luz em profundidades diferentes (as de longe são desfocadas). */
const SHARDS = [
  { left: "6%", top: "18%", size: 70, rot: 18, speed: 0.45, depth: -40, blur: 6, hue: "#ff3d9a", o: 0.5 },
  { left: "44%", top: "8%", size: 36, rot: -24, speed: 0.6, depth: -60, blur: 10, hue: "#38d9ff", o: 0.4 },
  { left: "52%", top: "74%", size: 110, rot: 32, speed: -0.25, depth: 55, blur: 0, hue: "#ffb020", o: 0.55 },
  { left: "88%", top: "12%", size: 54, rot: -8, speed: 0.3, depth: -25, blur: 3, hue: "#9b6bff", o: 0.6 },
  { left: "92%", top: "68%", size: 150, rot: 50, speed: -0.4, depth: 80, blur: 0, hue: "#7cff6b", o: 0.35 },
  { left: "28%", top: "86%", size: 46, rot: 12, speed: 0.15, depth: 20, blur: 2, hue: "#38d9ff", o: 0.5 },
];

const DOTS = Array.from({ length: 26 }, (_, i) => ({
  left: `${(i * 37.3) % 100}%`,
  top: `${(i * 61.7) % 100}%`,
  s: 1 + (i % 3),
  depth: ((i % 5) - 2) * 14,
  speed: 0.1 + (i % 4) * 0.12,
}));

export function HeroLayers() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {DOTS.map((d, i) => (
        <Parallax key={`d${i}`} speed={d.speed} className="absolute" style={{ left: d.left, top: d.top }}>
          <Depth depth={d.depth}>
            <span className="block rounded-full bg-white" style={{ width: d.s, height: d.s, opacity: 0.25 + (i % 3) * 0.2, boxShadow: "0 0 8px rgba(255,255,255,.8)" }} />
          </Depth>
        </Parallax>
      ))}
      {SHARDS.map((s, i) => (
        <Parallax key={`s${i}`} speed={s.speed} className="absolute" style={{ left: s.left, top: s.top }}>
          <Depth depth={s.depth}>
            <div
              className="rounded-[22%]"
              style={{
                width: s.size,
                height: s.size * 1.3,
                transform: `rotate(${s.rot}deg)`,
                filter: s.blur ? `blur(${s.blur}px)` : undefined,
                opacity: s.o,
                background: `linear-gradient(135deg, rgba(255,255,255,.35), ${s.hue}33 45%, rgba(255,255,255,.04))`,
                border: "1px solid rgba(255,255,255,.35)",
                boxShadow: `0 0 40px -6px ${s.hue}88, inset 0 0 18px rgba(255,255,255,.12)`,
              }}
            />
          </Depth>
        </Parallax>
      ))}
    </div>
  );
}

/** Palavra gigante vazada que corre de lado conforme a rolagem. */
export function GiantWord({ text, speed = 0.35, className = "" }: { text: string; speed?: number; className?: string }) {
  return (
    <Parallax axis="x" speed={speed} className={`pointer-events-none absolute inset-x-0 overflow-visible select-none ${className}`} innerClassName="whitespace-nowrap">
      <span aria-hidden className="font-display block text-[22vw] leading-none font-bold text-transparent" style={{ WebkitTextStroke: "1px rgba(244,241,234,.07)" }}>
        {text}
      </span>
    </Parallax>
  );
}
