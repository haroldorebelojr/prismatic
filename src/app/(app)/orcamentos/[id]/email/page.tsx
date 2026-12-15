import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { canSeeQuote } from "@/lib/permissions";
import { PageHeader } from "@/components/ui";
import { dateBR } from "@/lib/format";
import { mailConfigured, publicBaseUrl } from "@/lib/mail";
import { quoteEmailDraft } from "@/lib/quote-share";
import { EmailForm } from "./email-form";

export const metadata = { title: "Enviar orçamento" };

export default async function EmailQuotePage({ params }: PageProps<"/orcamentos/[id]/email">) {
  const { id } = await params;
  const [q] = await db.select().from(schema.quotes).where(eq(schema.quotes.id, Number(id)));
  const user = await requireUser();
  if (!q || !canSeeQuote(user, q)) notFound();
  const h = await headers();
  const draft = await quoteEmailDraft(q.id, publicBaseUrl(h.get("x-forwarded-host") ?? h.get("host"), h.get("x-forwarded-proto")));
  const smtp = mailConfigured();
  return (
    <>
      <PageHeader
        title={`Enviar orçamento nº ${q.number}`}
        subtitle={`Para ${draft.customerName}. O texto vem do modelo em Configurações e pode ser mudado aqui antes de enviar.`}
        actions={<Link href={`/orcamentos/${q.id}`} className="btn-secondary">← Voltar</Link>}
      />
      {q.sentAt && <p className="mb-4 rounded-md bg-sky-50 px-3 py-2 text-sm text-sky-800">Já enviado em {dateBR(q.sentAt)}. Pode enviar de novo se precisar.</p>}
      {!smtp && (
        <div className="mb-4 rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-900">
          O envio direto pelo sistema ainda não está ligado (falta configurar o e-mail de saída no servidor, veja o README).
          Enquanto isso, use “Abrir no Gmail” ou “Abrir no meu e-mail”: o rascunho abre pronto, você só clica em enviar.
        </div>
      )}
      <EmailForm quoteId={q.id} draft={draft} smtp={smtp} />
      <p className="mt-4 text-sm text-slate-500">
        Link que o cliente recebe: <a href={draft.link} target="_blank" className="text-indigo-700 hover:underline">{draft.link}</a>. Ele vê o orçamento e pode aprovar ali mesmo.
      </p>
    </>
  );
}
