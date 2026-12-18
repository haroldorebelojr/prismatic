"use client";

import type { CSSProperties, ReactNode } from "react";

/** Cartão em que a luz da cor de destaque segue o mouse. */
export function SpotCard({ accent, className = "", children }: { accent: string; className?: string; children: ReactNode }) {
  return (
    <div
      className={`spot-card ${className}`}
      style={{ "--accent": accent } as CSSProperties}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
        e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
      }}
    >
      {children}
    </div>
  );
}
