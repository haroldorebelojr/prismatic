import { desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { canSeeQuote } from "@/lib/permissions";
import { isImage, removeUpload } from "@/lib/uploads";
import { AttachmentsUpload } from "./attachments-upload";

async function deleteAttachment(f: FormData) {
  "use server";
  const user = await requireUser();
  const id = Number(f.get("id"));
  const [row] = await db
    .select({ createdById: schema.quotes.createdById })
    .from(schema.quoteAttachments)
    .innerJoin(schema.quotes, eq(schema.quotes.id, schema.quoteAttachments.quoteId))
    .where(eq(schema.quoteAttachments.id, id));
  if (!row || !canSeeQuote(user, row)) return;
  const [a] = await db.delete(schema.quoteAttachments).where(eq(schema.quoteAttachments.id, id)).returning();
  if (a) await removeUpload(a.storedName);
  revalidatePath("/", "layout");
}

const kb = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1).replace(".", ",")} MB` : `${Math.ceil(n / 1024)} KB`);

/** Anexos do cliente: no orçamento (com envio) e na OP (só leitura ou também com envio). */
export async function Attachments({ quoteId, editable = true, title = "Arquivos do cliente (desenho, planta, fotos)" }: { quoteId: number; editable?: boolean; title?: string }) {
  const list = await db.select().from(schema.quoteAttachments).where(eq(schema.quoteAttachments.quoteId, quoteId)).orderBy(desc(schema.quoteAttachments.id));
  if (!editable && !list.length) return null;
  return (
    <div className="card mb-6 p-4">
      <h2 className="mb-3 font-semibold">{title}</h2>
      {list.length > 0 && (
        <div className="mb-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {list.map((a) => (
            <div key={a.id} className="overflow-hidden rounded-md border border-slate-200">
              <a href={`/api/anexos/${a.id}`} target="_blank" rel="noreferrer" className="block">
                {isImage(a.mime) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/api/anexos/${a.id}`} alt={a.fileName} className="h-32 w-full bg-slate-50 object-contain" />
                ) : (
                  <div className="flex h-32 items-center justify-center bg-slate-50 text-2xl font-semibold uppercase text-slate-400">{a.fileName.split(".").pop()}</div>
                )}
              </a>
              <div className="flex items-center justify-between gap-2 p-2 text-xs">
                <a href={`/api/anexos/${a.id}?baixar=1`} className="truncate text-indigo-700 hover:underline" title={a.fileName}>{a.fileName}</a>
                <span className="shrink-0 text-slate-400">{kb(a.size)}</span>
              </div>
              {editable && (
                <form action={deleteAttachment} className="px-2 pb-2 text-right"><input type="hidden" name="id" value={a.id} /><button className="text-xs text-rose-700 hover:underline">remover</button></form>
              )}
            </div>
          ))}
        </div>
      )}
      {editable && <AttachmentsUpload quoteId={quoteId} />}
    </div>
  );
}

/** Lista simples para a ficha impressa da oficina. */
export async function attachmentsFor(quoteId: number) {
  return db.select().from(schema.quoteAttachments).where(eq(schema.quoteAttachments.quoteId, quoteId)).orderBy(desc(schema.quoteAttachments.id));
}
