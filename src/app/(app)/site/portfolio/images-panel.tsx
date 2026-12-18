"use client";

import { FormError } from "@/components/ui";
import { useFormAction } from "@/components/use-form-action";
import { deletePortfolioImage, makeCover, uploadPortfolioImages } from "../actions";

export function ImagesPanel({ itemId, images }: { itemId: number; images: { id: number }[] }) {
  const [state, onSubmit, pending] = useFormAction(uploadPortfolioImages);
  return (
    <div className="card space-y-4 p-5">
      <h2 className="text-sm font-semibold text-slate-700">Fotos</h2>
      {images.length === 0 && <p className="text-sm text-slate-500">Sem fotos, o site mostra uma capa desenhada. Fotos reais vendem muito mais.</p>}
      <div className="grid grid-cols-2 gap-3">
        {images.map((img, i) => (
          <div key={img.id} className="group relative overflow-hidden rounded-lg border border-slate-200">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/site/publico/imagem/${img.id}`} alt="" className="h-32 w-full object-cover" />
            {i === 0 && <span className="absolute top-1 left-1 rounded bg-black/70 px-1.5 py-0.5 text-[10px] text-white">Capa</span>}
            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/60 px-2 py-1 text-[11px] text-white opacity-0 transition group-hover:opacity-100">
              {i > 0 ? (
                <form action={makeCover}><input type="hidden" name="id" value={img.id} /><button>Usar como capa</button></form>
              ) : <span />}
              <form action={deletePortfolioImage}><input type="hidden" name="id" value={img.id} /><button className="text-rose-300">Apagar</button></form>
            </div>
          </div>
        ))}
      </div>
      <form onSubmit={onSubmit} className="space-y-2">
        <input type="hidden" name="itemId" value={itemId} />
        <FormError message={state?.error} />
        <input type="file" name="images" multiple accept="image/jpeg,image/png,image/webp,image/gif" className="block w-full text-sm" />
        <button className="btn-secondary" disabled={pending}>{pending ? "Enviando…" : "Enviar fotos"}</button>
        <p className="text-xs text-slate-500">JPG, PNG ou WebP até 20 MB. Dica: fotos na horizontal, com o neon aceso e o ambiente escuro.</p>
      </form>
    </div>
  );
}
