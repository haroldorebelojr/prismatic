import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { readUpload } from "@/lib/uploads";

export const dynamic = "force-dynamic";

/** Foto do portfólio, aberta a qualquer visitante (só de trabalho publicado). */
export async function GET(_req: Request, ctx: RouteContext<"/api/site/publico/imagem/[id]">) {
  const { id } = await ctx.params;
  const n = Number(id);
  if (!Number.isInteger(n) || n <= 0) return new Response("Não encontrado", { status: 404 });
  const [img] = await db
    .select({ storedName: schema.portfolioImages.storedName, mime: schema.portfolioImages.mime })
    .from(schema.portfolioImages)
    .innerJoin(schema.portfolioItems, eq(schema.portfolioItems.id, schema.portfolioImages.itemId))
    .where(and(eq(schema.portfolioImages.id, n), eq(schema.portfolioItems.published, true)));
  if (!img || !/^image\/(png|jpe?g|gif|webp)$/.test(img.mime)) return new Response("Não encontrado", { status: 404 });
  try {
    const data = await readUpload(img.storedName);
    return new Response(new Uint8Array(data), {
      headers: { "Content-Type": img.mime, "X-Content-Type-Options": "nosniff", "Cache-Control": "public, max-age=604800, immutable" },
    });
  } catch {
    return new Response("Não encontrado", { status: 404 });
  }
}
