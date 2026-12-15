"use server";

import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { requireRole } from "@/lib/auth";
import { draftQuoteFromRequest } from "@/lib/ai/quote-agent";
import { aiConfigured } from "@/lib/ai/run";
import { allowedFile, MAX_UPLOAD_BYTES, saveUpload } from "@/lib/uploads";

export type DraftState = { error?: string } | undefined;

/** Lê o pedido (texto + desenhos/fotos), cria o rascunho e anexa os arquivos ao orçamento. */
export async function draftWithAi(_prev: DraftState, f: FormData): Promise<DraftState> {
  const user = await requireRole("ADMIN", "VENDAS");
  if (!aiConfigured()) return { error: "A IA ainda não está ligada (Configurações → Agentes de IA)." };
  const request = String(f.get("request") ?? "").trim().slice(0, 20000);
  const files = f.getAll("files").filter((x): x is File => x instanceof File && x.size > 0);
  if (!request && !files.length) return { error: "Cole o pedido do cliente ou envie um desenho/foto." };
  for (const file of files) {
    if (file.size > MAX_UPLOAD_BYTES) return { error: `${file.name}: maior que 25 MB.` };
    if (!allowedFile(file.name)) return { error: `${file.name}: tipo de arquivo não aceito.` };
  }
  const loaded = await Promise.all(files.map(async (file) => ({ file, data: Buffer.from(await file.arrayBuffer()) })));
  const r = await draftQuoteFromRequest(request, user.id, loaded.map(({ file, data }) => ({ name: file.name, mime: file.type || "application/octet-stream", data })));
  if ("error" in r && r.error) return { error: r.error };
  if (!("id" in r) || !r.id) return { error: "O agente não conseguiu montar o rascunho." };
  for (const { file } of loaded) {
    const stored = await saveUpload(file);
    await db.insert(schema.quoteAttachments).values({ quoteId: r.id, fileName: file.name.slice(0, 200), storedName: stored, mime: file.type || "application/octet-stream", size: file.size, note: "Enviado com o pedido (agente de orçamento)", userId: user.id });
  }
  redirect(`/orcamentos/${r.id}/editar?ia=1`);
}
