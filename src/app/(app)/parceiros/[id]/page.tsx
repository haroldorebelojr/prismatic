import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq, ne } from "drizzle-orm";
import { db, schema } from "@/db";
import { Badge, PageHeader } from "@/components/ui";
import { dateBR, ENTRY_STATUS_COLOR, ENTRY_STATUS_LABEL, money, number, QUOTE_STATUS_COLOR, QUOTE_STATUS_LABEL } from "@/lib/format";
import { PartnerForm } from "../partner-form";
import { deletePartner } from "../actions";

export default async function PartnerPage({ params, searchParams }: PageProps<"/parceiros/[id]">) {
  const { id } = await params;
  const { erro } = await searchParams;
  const [partner] = await db.select().from(schema.partners).where(eq(schema.partners.id, Number(id)));
  if (!partner) notFound();
  const q = schema.quotes;
  const fe = schema.financialEntries;
  const [quotes, commissions] = await Promise.all([
    db
      .select({ id: q.id, number: q.number, title: q.title, status: q.status, total: q.total, pct: q.partnerCommissionPercent, createdAt: q.createdAt, customer: schema.customers.name })
      .from(q)
      .innerJoin(schema.customers, eq(schema.customers.id, q.customerId))
      .where(eq(q.partnerId, partner.id))
      .orderBy(desc(q.number))
      .limit(50),
    db.select().from(fe).where(and(eq(fe.partnerId, partner.id), ne(fe.status, "CANCELADO"))).orderBy(desc(fe.dueDate)).limit(50),
  ]);
  const open = commissions.reduce((s, c) => s + (["ABERTO", "PARCIAL"].includes(c.status) ? Number(c.amount) - Number(c.paidAmount) : 0), 0);
  return (
    <>
      <PageHeader title={partner.name} subtitle={`${partner.kind ?? "Parceiro"} · comissão de ${number(partner.commissionPercent)}%`} />
      {erro === "possui-orcamentos" && <p className="mb-4 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">Este parceiro tem orçamentos e não pode ser excluído. Desmarque “Ativo” para escondê-lo.</p>}
      <PartnerForm partner={{ ...partner, commissionPercent: String(Number(partner.commissionPercent)) }} />
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="card">
          <h2 className="p-4 font-semibold">Orçamentos indicados</h2>
          <ul className="divide-y divide-slate-100 text-sm">
            {quotes.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-2 px-4 py-2">
                <Link href={`/orcamentos/${o.id}`} className="text-indigo-700 hover:underline">nº {o.number}</Link>
                <span className="flex-1 truncate text-slate-600">{o.customer}{o.title ? ` · ${o.title}` : ""}</span>
                <Badge label={QUOTE_STATUS_LABEL[o.status]} color={QUOTE_STATUS_COLOR[o.status]} />
                <span className="w-24 text-right font-medium">{money(o.total)}</span>
              </li>
            ))}
            {quotes.length === 0 && <li className="px-4 py-3 text-slate-500">Escolha este parceiro em “Indicado por” no orçamento.</li>}
          </ul>
        </div>
        <div className="card">
          <div className="flex items-center justify-between p-4">
            <h2 className="font-semibold">Comissões</h2>
            <span className="text-sm">A pagar: <b className="text-amber-700">{money(open)}</b></span>
          </div>
          <ul className="divide-y divide-slate-100 text-sm">
            {commissions.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-2 px-4 py-2">
                <Link href={`/financeiro/${c.id}`} className="flex-1 truncate text-indigo-700 hover:underline">{c.description}</Link>
                <span className="text-slate-500">{dateBR(c.dueDate)}</span>
                <Badge label={ENTRY_STATUS_LABEL[c.status]} color={ENTRY_STATUS_COLOR[c.status]} />
                <span className="w-24 text-right font-medium">{money(c.amount)}</span>
              </li>
            ))}
            {commissions.length === 0 && <li className="px-4 py-3 text-slate-500">A comissão aparece aqui quando o cliente paga um orçamento indicado.</li>}
          </ul>
          {partner.pixKey && <p className="border-t border-slate-100 px-4 py-3 text-sm text-slate-600">PIX para pagamento: <b>{partner.pixKey}</b></p>}
        </div>
      </div>
      <form action={deletePartner} className="mt-6"><input type="hidden" name="id" value={partner.id} /><button className="btn-danger">Excluir parceiro</button></form>
    </>
  );
}
