import Link from "next/link";
import { asc, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { Empty, LinkButton, PageHeader } from "@/components/ui";
import { money, number } from "@/lib/format";

export const metadata = { title: "Parceiros" };

export default async function PartnersPage() {
  const p = schema.partners;
  const rows = await db
    .select({
      p,
      quotes: sql<number>`(select count(*)::int from quotes q where q.partner_id = ${p.id})`,
      approved: sql<string>`(select coalesce(sum(q.total), 0) from quotes q where q.partner_id = ${p.id} and q.status = 'APROVADO')`,
      toPay: sql<string>`(select coalesce(sum(e.amount - e.paid_amount), 0) from financial_entries e where e.partner_id = ${p.id} and e.status in ('ABERTO', 'PARCIAL'))`,
      paid: sql<string>`(select coalesce(sum(e.paid_amount), 0) from financial_entries e where e.partner_id = ${p.id} and e.status <> 'CANCELADO')`,
    })
    .from(p)
    .orderBy(asc(p.name));
  return (
    <>
      <PageHeader
        title="Parceiros e afiliados"
        subtitle="Cerimonialistas, arquitetos e outros que indicam seus serviços. A comissão entra no preço do orçamento e vira conta a pagar quando o cliente paga."
        actions={<LinkButton href="/parceiros/novo">Novo parceiro</LinkButton>}
      />
      <div className="card overflow-x-auto">
        {rows.length === 0 ? (
          <Empty>Nenhum parceiro cadastrado.</Empty>
        ) : (
          <table className="table">
            <thead>
              <tr><th>Parceiro</th><th>Contato</th><th className="text-right">Comissão</th><th className="text-right">Orçamentos</th><th className="text-right">Vendas aprovadas</th><th className="text-right">A pagar</th><th className="text-right">Já pago</th></tr>
            </thead>
            <tbody>
              {rows.map(({ p: r, quotes, approved, toPay, paid }) => (
                <tr key={r.id} className={r.active ? "" : "opacity-50"}>
                  <td><Link href={`/parceiros/${r.id}`} className="font-medium text-indigo-700 hover:underline">{r.name}</Link><div className="text-xs text-slate-500">{r.kind}</div></td>
                  <td className="text-slate-600">{r.phone}<div className="text-xs">{r.email}</div></td>
                  <td className="text-right">{number(r.commissionPercent)}%</td>
                  <td className="text-right">{quotes}</td>
                  <td className="text-right">{money(approved)}</td>
                  <td className="text-right font-medium text-amber-700">{money(toPay)}</td>
                  <td className="text-right text-emerald-700">{money(paid)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
