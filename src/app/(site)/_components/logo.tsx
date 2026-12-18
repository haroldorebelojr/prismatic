/** Marca: um prisma que divide a luz. */
export function PrismMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <defs>
        <linearGradient id="pm-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff3d9a" />
          <stop offset=".35" stopColor="#ffb020" />
          <stop offset=".65" stopColor="#38d9ff" />
          <stop offset="1" stopColor="#9b6bff" />
        </linearGradient>
      </defs>
      <path d="M16 3 29 27H3Z" fill="none" stroke="url(#pm-g)" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M0 18h11" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M11 18 16 3l-5 15Z" fill="url(#pm-g)" opacity=".5" />
    </svg>
  );
}

export function Wordmark({ company }: { company: string }) {
  const [first, ...rest] = company.split(/\s+/);
  return (
    <span className="flex items-baseline gap-2 leading-none">
      <span className="font-display text-lg font-bold tracking-tight">{first}</span>
      {rest.length > 0 && <span className="hidden text-xs text-[var(--muted)] lg:inline">{rest.join(" ")}</span>}
    </span>
  );
}
