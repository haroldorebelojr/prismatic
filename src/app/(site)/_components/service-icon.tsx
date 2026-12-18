/** Ícones de linha dos serviços, desenhados como tubos de luz. */
export function ServiceIcon({ k, color }: { k: string; color: string }) {
  const common = { fill: "none", stroke: color, strokeWidth: 2.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 48 48" className="h-12 w-12" style={{ filter: `drop-shadow(0 0 6px ${color})` }} aria-hidden>
      {k === "NEON" && <path {...common} d="M8 30c4-10 8-10 10 0s6 10 10 0 6-10 10 0 4 4 4 4M10 38h28" />}
      {k === "LETRA_CAIXA" && (
        <g {...common}>
          <path d="M10 36 18 12l8 24M13 28h10" />
          <path d="M14 39 22 15M30 12v24h8" opacity=".45" transform="translate(3 3)" />
          <path d="M30 12v24h8" />
        </g>
      )}
      {k === "ACRILICO" && (
        <g {...common}>
          <rect x="9" y="12" width="22" height="26" rx="3" />
          <rect x="17" y="8" width="22" height="26" rx="3" opacity=".5" />
          <path d="M6 42 42 6" strokeDasharray="2 4" opacity=".6" />
        </g>
      )}
      {k === "SINALIZACAO" && (
        <g {...common}>
          <rect x="8" y="10" width="32" height="20" rx="3" />
          <path d="M16 20h14m-5-5 5 5-5 5M24 30v10M18 40h12" />
        </g>
      )}
      {k === "FACHADA" && (
        <g {...common}>
          <path d="M6 40h36M10 40V18h28v22M10 18l3-8h22l3 8" />
          <path d="M16 26h16" />
          <rect x="15" y="31" width="7" height="9" />
          <rect x="26" y="31" width="7" height="6" />
        </g>
      )}
      {k === "EVENTOS" && (
        <g {...common}>
          <path d="M24 38s-13-7.5-13-17a7 7 0 0 1 13-3.5A7 7 0 0 1 37 21c0 9.5-13 17-13 17Z" />
          <path d="M8 8l2 2m30-2-2 2M24 4v3" />
        </g>
      )}
    </svg>
  );
}
