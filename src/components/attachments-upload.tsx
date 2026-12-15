"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

export function AttachmentsUpload({ quoteId }: { quoteId: number }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const send = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    setError(null);
    const fd = new FormData();
    fd.set("quoteId", String(quoteId));
    for (const f of Array.from(files)) fd.append("files", f);
    const res = await fetch("/api/anexos", { method: "POST", body: fd });
    const body = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) setError(body.error ?? "Não foi possível enviar.");
    if (input.current) input.current.value = "";
    router.refresh();
  };
  return (
    <div
      className="rounded-md border-2 border-dashed border-slate-200 p-4 text-center text-sm text-slate-500"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => { e.preventDefault(); send(e.dataTransfer.files); }}
    >
      <input ref={input} type="file" multiple className="hidden" onChange={(e) => send(e.target.files)} />
      {busy ? "Enviando..." : <>Arraste aqui o desenho, planta, foto ou PDF do cliente, ou <button type="button" className="text-indigo-700 hover:underline" onClick={() => input.current?.click()}>escolha os arquivos</button>. Até 25 MB cada.</>}
      {error && <div className="mt-2 text-rose-700">{error}</div>}
    </div>
  );
}
