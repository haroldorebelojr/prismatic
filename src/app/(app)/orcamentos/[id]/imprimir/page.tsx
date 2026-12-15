import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { canSeeQuote } from "@/lib/permissions";
import { QuoteDocument } from "@/components/quote-document";
import { getSettings } from "../../../produtos/queries";
import { PrintButton } from "./print-button";

export const metadata = { title: "Orçamento" };

export default async function PrintQuotePage({ params }: PageProps<"/orcamentos/[id]/imprimir">) {
  const { id } = await params;
  const [row] = await db
    .select({ q: schema.quotes, c: schema.customers })
    .from(schema.quotes)
    .innerJoin(schema.customers, eq(schema.customers.id, schema.quotes.customerId))
    .where(eq(schema.quotes.id, Number(id)));
  const user = await requireUser();
  if (!row || !canSeeQuote(user, row.q)) notFound();
  const { q, c } = row;
  const [items, s] = await Promise.all([
    db.select().from(schema.quoteItems).where(eq(schema.quoteItems.quoteId, q.id)).orderBy(asc(schema.quoteItems.position)),
    getSettings(),
  ]);

  return (
    <>
      <div className="mb-4 flex gap-2 print:hidden">
        <Link href={`/orcamentos/${q.id}`} className="btn-secondary">← Voltar</Link>
        <PrintButton />
      </div>
      <QuoteDocument q={q} c={c} items={items} s={s} />
    </>
  );
}
