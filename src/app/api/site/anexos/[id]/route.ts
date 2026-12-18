import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { readUpload } from "@/lib/uploads";

export const dynamic = "force-dynamic";

/** Arquivo que o visitante mandou junto com o pedido de orçamento (só gestor). */
export async function GET(req: Request, ctx: RouteContext<"/api/site/anexos/[id]">) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return new Response("Não autorizado", { status: 401 });
  const { id } = await ctx.params;
  const [f] = await db.select().from(schema.siteLeadFiles).where(eq(schema.siteLeadFiles.id, Number(id)));
  if (!f) return new Response("Não encontrado", { status: 404 });
  let data: Buffer;
  try {
    data = await readUpload(f.storedName);
  } catch {
    return new Response("Arquivo não está mais no servidor", { status: 410 });
  }
  const inline = !new URL(req.url).searchParams.has("baixar") && /^(image\/(png|jpe?g|gif|webp)|application\/pdf)$/.test(f.mime);
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": inline ? f.mime : "application/octet-stream",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(f.fileName)}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=3600",
    },
  });
}
