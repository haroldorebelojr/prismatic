import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { canSeeQuote } from "@/lib/permissions";
import { readUpload } from "@/lib/uploads";

export const dynamic = "force-dynamic";

/** Abre o anexo no navegador (imagem/PDF) ou baixa (?baixar=1). */
export async function GET(req: Request, ctx: RouteContext<"/api/anexos/[id]">) {
  const user = await getCurrentUser();
  if (!user) return new Response("Não autorizado", { status: 401 });
  const { id } = await ctx.params;
  const [a] = await db.select().from(schema.quoteAttachments).where(eq(schema.quoteAttachments.id, Number(id)));
  if (!a) return new Response("Não encontrado", { status: 404 });
  const [q] = await db.select({ createdById: schema.quotes.createdById }).from(schema.quotes).where(eq(schema.quotes.id, a.quoteId));
  if (!q || !canSeeQuote(user, q)) return new Response("Não encontrado", { status: 404 });
  let data: Buffer;
  try {
    data = await readUpload(a.storedName);
  } catch {
    return new Response("Arquivo não está mais no servidor", { status: 410 });
  }
  const download = new URL(req.url).searchParams.has("baixar");
  const inline = !download && /^(image\/(png|jpe?g|gif|webp)|application\/pdf)$/.test(a.mime);
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": inline ? a.mime : "application/octet-stream",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(a.fileName)}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=3600",
    },
  });
}
