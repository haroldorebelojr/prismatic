/**
 * Capa desenhada para trabalhos que ainda não têm foto.
 * Cada categoria tem sua cena; a cor de destaque e o título vêm do trabalho.
 */
export function CoverArt({ uid, category, accent, title }: { uid: string; category: string; accent: string; title: string }) {
  const word = (title.split(/[\s·—-]+/).find((w) => w.length > 2) ?? title).slice(0, 12);
  const g = (n: string) => `${n}-${uid}`;
  return (
    <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" className="zoom-img absolute inset-0 h-full w-full" role="img" aria-label={title}>
      <defs>
        <filter id={g("glow")} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="10" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id={g("wide")} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="40" />
        </filter>
        <radialGradient id={g("spot")} cx=".5" cy=".45" r=".7">
          <stop offset="0" stopColor={accent} stopOpacity=".28" />
          <stop offset="1" stopColor="#07060b" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={g("acr")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".5" />
          <stop offset=".4" stopColor={accent} stopOpacity=".25" />
          <stop offset="1" stopColor="#fff" stopOpacity=".05" />
        </linearGradient>
        <linearGradient id={g("side")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a2730" />
          <stop offset="1" stopColor="#141218" />
        </linearGradient>
      </defs>
      <rect width="800" height="600" fill="#0d0b12" />
      <rect width="800" height="600" fill={`url(#${g("spot")})`} />
      <Scene category={category} accent={accent} word={word} g={g} />
    </svg>
  );
}

function Scene({ category, accent, word, g }: { category: string; accent: string; word: string; g: (n: string) => string }) {
  switch (category) {
    case "NEON":
    case "EVENTOS":
      return (
        <>
          {/* parede de tijolos */}
          <g opacity=".5" stroke="#000" strokeWidth="3">
            {Array.from({ length: 18 }, (_, r) => (
              <line key={`h${r}`} x1="0" x2="800" y1={r * 34} y2={r * 34} />
            ))}
            {Array.from({ length: 18 }, (_, r) =>
              Array.from({ length: 10 }, (_, c) => <line key={`v${r}-${c}`} x1={c * 88 + (r % 2) * 44} x2={c * 88 + (r % 2) * 44} y1={r * 34} y2={r * 34 + 34} />),
            )}
          </g>
          <rect width="800" height="600" fill="#0d0b12" opacity=".55" />
          <ellipse cx="400" cy="300" rx="300" ry="140" fill={accent} opacity=".35" filter={`url(#${g("wide")})`} />
          <rect x="150" y="200" width="500" height="200" rx="18" fill="#fff" opacity=".04" stroke="#fff" strokeOpacity=".12" />
          <text
            x="400"
            y="330"
            textAnchor="middle"
            style={{ fontFamily: "var(--font-neon-script), 'Brush Script MT', cursive" }}
            fontSize={Math.min(150, 900 / Math.max(4, word.length))}
            fill="#fff"
            stroke={accent}
            strokeWidth="3"
            filter={`url(#${g("glow")})`}
          >
            {word}
          </text>
          {category === "EVENTOS" && (
            <g opacity=".7">
              {Array.from({ length: 22 }, (_, i) => (
                <circle key={i} cx={40 + ((i * 137) % 720)} cy={40 + ((i * 89) % 160)} r={2 + (i % 3)} fill="#ffd9a0" filter={`url(#${g("glow")})`} />
              ))}
            </g>
          )}
        </>
      );
    case "LETRA_CAIXA":
    case "FACHADA": {
      const text = word.toUpperCase().slice(0, 9);
      const fs = Math.min(120, 500 / (Math.max(3, text.length) * 0.82)); // cabe no recorte quadrado (faixa central de 600 px)
      return (
        <>
          {/* fachada */}
          <rect x="0" y="0" width="800" height="600" fill="#15131a" />
          <g stroke="#fff" strokeOpacity=".05">
            {Array.from({ length: 9 }, (_, i) => (
              <line key={i} x1={i * 100} x2={i * 100} y1="0" y2="600" />
            ))}
          </g>
          {category === "FACHADA" && (
            <>
              <rect x="80" y="390" width="640" height="210" fill="#0b0a0f" />
              <rect x="110" y="410" width="270" height="170" fill={accent} opacity=".08" stroke="#fff" strokeOpacity=".1" />
              <rect x="420" y="410" width="270" height="170" fill={accent} opacity=".08" stroke="#fff" strokeOpacity=".1" />
            </>
          )}
          <ellipse cx="400" cy="250" rx="320" ry="90" fill={accent} opacity=".45" filter={`url(#${g("wide")})`} />
          <g fontFamily="'Arial Black','Helvetica Neue',sans-serif" fontWeight="900" fontSize={fs} textAnchor="middle" letterSpacing="4">
            <text x="410" y="310" fill={`url(#${g("side")})`}>{text}</text>
            <text x="405" y="305" fill={`url(#${g("side")})`}>{text}</text>
            <text x="400" y="300" fill="#fff" stroke={accent} strokeWidth="2" filter={`url(#${g("glow")})`}>{text}</text>
          </g>
        </>
      );
    }
    case "SINALIZACAO":
      return (
        <>
          <rect x="0" y="0" width="800" height="600" fill="#17151c" />
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(${130 + i * 190} ${200 + (i % 2) * 30})`}>
              <rect width="160" height="200" rx="16" fill={`url(#${g("acr")})`} stroke="#fff" strokeOpacity=".35" />
              <rect x="8" y="8" width="144" height="184" rx="10" fill="#0d0b12" opacity=".55" />
              <circle cx="80" cy="70" r="30" fill="none" stroke={accent} strokeWidth="6" filter={`url(#${g("glow")})`} />
              {i === 0 && <path d="M65 70h30m-10-12 12 12-12 12" stroke={accent} strokeWidth="6" fill="none" strokeLinecap="round" />}
              {i === 1 && <path d="M80 50v30m0 10v2" stroke={accent} strokeWidth="6" strokeLinecap="round" />}
              {i === 2 && <path d="M70 60h20v20h-20z" stroke={accent} strokeWidth="5" fill="none" />}
              <rect x="30" y="125" width="100" height="10" rx="5" fill="#fff" opacity=".7" />
              <rect x="45" y="145" width="70" height="8" rx="4" fill="#fff" opacity=".3" />
            </g>
          ))}
        </>
      );
    default: {
      // ACRILICO: camadas translúcidas sobrepostas
      return (
        <>
          <ellipse cx="420" cy="320" rx="260" ry="160" fill={accent} opacity=".3" filter={`url(#${g("wide")})`} />
          {[0, 1, 2, 3].map((i) => (
            <rect
              key={i}
              x={220 + i * 40}
              y={150 + i * 28}
              width="300"
              height="220"
              rx="22"
              fill={`url(#${g("acr")})`}
              stroke="#fff"
              strokeOpacity={0.5 - i * 0.08}
              transform={`rotate(${-8 + i * 5} 400 300)`}
              opacity={0.85 - i * 0.12}
            />
          ))}
          <text x="420" y="330" textAnchor="middle" fontFamily="'Helvetica Neue',sans-serif" fontWeight="800" fontSize="54" fill="#fff" opacity=".9" letterSpacing="-2" filter={`url(#${g("glow")})`}>
            {word}
          </text>
          <path d="M160 470 L640 470" stroke="#fff" strokeOpacity=".15" />
        </>
      );
    }
  }
}

export const CATEGORY_LABEL: Record<string, string> = {
  NEON: "Neon LED",
  LETRA_CAIXA: "Letra caixa",
  ACRILICO: "Acrílico a laser",
  SINALIZACAO: "Sinalização",
  FACHADA: "Fachada",
  EVENTOS: "Eventos",
};
