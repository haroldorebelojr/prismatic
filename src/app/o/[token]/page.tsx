import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { QuoteDocument } from "@/components/quote-document";
import { dateBR, todayISO } from "@/lib/format";
import { AcceptForm } from "./accept-form";

export const metadata = { title: "Orçamento", robots: { index: false, follow: false } };

export default async function PublicQuotePage({ params, searchParams }: PageProps<"/o/[token]">) {
  const { token } = await params;
  const { ok } = await searchParams;
  if (!token || token.length < 20) notFound();
  const [row] = await db
    .select({ q: schema.quotes, c: schema.customers })
    .from(schema.quotes)
    .innerJoin(schema.customers, eq(schema.customers.id, schema.quotes.customerId))
    .where(eq(schema.quotes.publicToken, token));
  if (!row || row.q.status === "CANCELADO") notFound();
  const { q, c } = row;
  const [items, [s]] = await Promise.all([
    db.select().from(schema.quoteItems).where(eq(schema.quoteItems.quoteId, q.id)).orderBy(asc(schema.quoteItems.position)),
    db.select().from(schema.settings),
  ]);
  const expired = Boolean(q.validUntil && q.validUntil < todayISO());
  const canAccept = ["RASCUNHO", "ENVIADO"].includes(q.status) && !expired;
  return (
    <main className="min-h-screen bg-slate-100 px-4 py-8 print:bg-white print:p-0">
      <div className="mx-auto mb-4 max-w-3xl print:hidden">
        {q.status === "APROVADO" ? (
          <div className="rounded-lg bg-emerald-50 p-4 text-emerald-800">
            {ok ? "Obrigado! Recebemos sua aprovação e já vamos programar a produção." : `Orçamento aprovado em ${dateBR(q.approvedAt)}.`}
          </div>
        ) : q.status === "RECUSADO" ? (
          <div className="rounded-lg bg-slate-200 p-4 text-slate-700">Este orçamento foi marcado como recusado. Fale com a gente se quiser revisar.</div>
        ) : expired ? (
          <div className="rounded-lg bg-amber-50 p-4 text-amber-800">A validade deste orçamento terminou em {dateBR(q.validUntil)}. Fale com a gente para atualizar os valores.</div>
        ) : null}
      </div>
      <QuoteDocument q={q} c={c} items={items} s={s} />
      {canAccept && (
        <div className="mx-auto mt-6 max-w-3xl print:hidden">
          <AcceptForm token={token} name={c.contactName || c.name} />
        </div>
      )}
    </main>
  );
}
