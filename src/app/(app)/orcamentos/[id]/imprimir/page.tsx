import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { dateBR, money, number } from "@/lib/format";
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
  if (!row) notFound();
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
      <article className="mx-auto max-w-3xl bg-white p-10 text-sm shadow print:max-w-none print:p-0 print:shadow-none">
        <header className="mb-8 flex items-start justify-between border-b-4 border-indigo-600 pb-4">
          <div>
            <div className="text-xl font-bold">{s.companyName}</div>
            <div className="text-slate-500">
              {[s.companyDocument && `CNPJ ${s.companyDocument}`, s.companyPhone, s.companyEmail].filter(Boolean).join(" · ")}
            </div>
            {s.companyAddress && <div className="text-slate-500">{s.companyAddress}</div>}
          </div>
          <div className="text-right">
            <div className="text-xs uppercase tracking-wide text-slate-500">Orçamento</div>
            <div className="text-2xl font-bold">nº {q.number}</div>
            <div className="text-slate-500">{dateBR(q.createdAt)}</div>
          </div>
        </header>

        <section className="mb-6">
          <div className="text-xs uppercase tracking-wide text-slate-500">Cliente</div>
          <div className="font-semibold">{c.name}</div>
          <div className="text-slate-600">
            {[c.document, c.contactName, c.phone, c.email].filter(Boolean).join(" · ")}
          </div>
          {(c.address || c.city) && <div className="text-slate-600">{[c.address, c.city && `${c.city}${c.state ? `/${c.state}` : ""}`].filter(Boolean).join(" · ")}</div>}
        </section>

        {q.title && <h2 className="mb-3 text-lg font-semibold">{q.title}</h2>}

        <table className="mb-6 w-full">
          <thead>
            <tr className="border-b border-slate-300 text-left text-xs uppercase text-slate-500">
              <th className="py-2">Descrição</th><th className="py-2 text-right">Qtd</th><th className="py-2 text-right">Valor un.</th><th className="py-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it) => (
              <tr key={it.id} className="border-b border-slate-100">
                <td className="py-2">
                  {it.description}
                  {Number(it.widthCm) > 0 && <div className="text-xs text-slate-500">{number(it.widthCm)} × {number(it.heightCm)} cm</div>}
                </td>
                <td className="py-2 text-right">{number(it.quantity)}</td>
                <td className="py-2 text-right">{money(it.unitPrice)}</td>
                <td className="py-2 text-right">{money(it.totalPrice)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mb-8 ml-auto w-64 space-y-1">
          <div className="flex justify-between"><span>Subtotal</span><span>{money(q.subtotal)}</span></div>
          {Number(q.discount) > 0 && <div className="flex justify-between"><span>Desconto</span><span>− {money(q.discount)}</span></div>}
          <div className="flex justify-between border-t border-slate-300 pt-1 text-lg font-bold"><span>Total</span><span>{money(q.total)}</span></div>
        </div>

        <section className="space-y-3 text-slate-700">
          <div className="flex gap-8">
            {q.validUntil && <div><span className="text-slate-500">Validade: </span>{dateBR(q.validUntil)}</div>}
            {q.deliveryDays && <div><span className="text-slate-500">Prazo de entrega: </span>{q.deliveryDays} dias úteis após aprovação</div>}
          </div>
          {q.notes && <p className="whitespace-pre-line">{q.notes}</p>}
          {s.quoteTerms && <p className="whitespace-pre-line text-xs text-slate-500">{s.quoteTerms}</p>}
        </section>

        <footer className="mt-16 grid grid-cols-2 gap-12 text-center text-xs text-slate-500">
          <div className="border-t border-slate-400 pt-1">{s.companyName}</div>
          <div className="border-t border-slate-400 pt-1">De acordo: {c.name}</div>
        </footer>
      </article>
    </>
  );
}
