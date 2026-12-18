"use client";

import { useEffect, useState } from "react";
import { Parallax } from "./parallax";

/** Fotos do trabalho com tela cheia (setas do teclado e toque). */
export function Gallery({ images, title }: { images: { src: string; alt: string }[]; title: string }) {
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => {
    if (open == null) return;
    const on = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") setOpen((i) => (i! + 1) % images.length);
      if (e.key === "ArrowLeft") setOpen((i) => (i! - 1 + images.length) % images.length);
    };
    window.addEventListener("keydown", on);
    document.documentElement.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", on);
      document.documentElement.style.overflow = "";
    };
  }, [open, images.length]);

  return (
    <>
      <div className="grid gap-4 md:grid-cols-2">
        {images.map((img, i) => (
          <button key={img.src} onClick={() => setOpen(i)} className={`group relative block overflow-hidden rounded-3xl border border-white/10 ${i === 0 && images.length % 2 ? "md:col-span-2" : ""}`}>
            <Parallax speed={-0.1} zoom={0.15} className="h-full" innerClassName="h-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.src} alt={img.alt || title} loading={i ? "lazy" : "eager"} className="zoom-img h-full w-full object-cover" />
            </Parallax>
          </button>
        ))}
      </div>
      {open != null && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/95 backdrop-blur" onClick={() => setOpen(null)} role="dialog" aria-label={title}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={images[open].src} alt={images[open].alt || title} className="max-h-[88vh] max-w-[92vw] rounded-xl object-contain" onClick={(e) => e.stopPropagation()} />
          <button className="absolute top-5 right-5 h-11 w-11 rounded-full border border-white/20 text-xl" onClick={() => setOpen(null)} aria-label="Fechar">×</button>
          {images.length > 1 && (
            <>
              <button className="absolute left-4 h-12 w-12 rounded-full border border-white/20 text-xl" onClick={(e) => { e.stopPropagation(); setOpen((open - 1 + images.length) % images.length); }} aria-label="Anterior">←</button>
              <button className="absolute right-4 h-12 w-12 rounded-full border border-white/20 text-xl" onClick={(e) => { e.stopPropagation(); setOpen((open + 1) % images.length); }} aria-label="Próxima">→</button>
              <div className="absolute bottom-5 text-sm text-white/60">{open + 1} / {images.length}</div>
            </>
          )}
        </div>
      )}
    </>
  );
}
