import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { canSeeQuote } from "@/lib/permissions";
import { allowedFile, MAX_UPLOAD_BYTES, saveUpload } from "@/lib/uploads";

export const dynamic = "force-dynamic";

/** Envio de anexos de um orçamento (vários arquivos de uma vez). */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Faça login de novo." }, { status: 401 });
  const form = await req.formData();
  const quoteId = Number(form.get("quoteId"));
  const [q] = await db.select({ id: schema.quotes.id, createdById: schema.quotes.createdById }).from(schema.quotes).where(eq(schema.quotes.id, quoteId));
  if (!q || !canSeeQuote(user, q)) return Response.json({ error: "Orçamento não encontrado." }, { status: 404 });
  const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (!files.length) return Response.json({ error: "Escolha pelo menos um arquivo." }, { status: 400 });
  const note = String(form.get("note") ?? "").trim().slice(0, 200) || null;
  for (const f of files) {
    if (f.size > MAX_UPLOAD_BYTES) return Response.json({ error: `${f.name}: maior que 25 MB.` }, { status: 400 });
    if (!allowedFile(f.name)) return Response.json({ error: `${f.name}: tipo de arquivo não aceito.` }, { status: 400 });
  }
  for (const f of files) {
    const stored = await saveUpload(f);
    await db.insert(schema.quoteAttachments).values({ quoteId, fileName: f.name.slice(0, 200), storedName: stored, mime: f.type || "application/octet-stream", size: f.size, note, userId: user.id });
  }
  return Response.json({ ok: true, count: files.length });
}
