import Link from "next/link";
import { and, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { Empty, LinkButton, PageHeader, StatusBadge } from "@/components/ui";
import { dateBR, money, QUOTE_STATUS_LABEL } from "@/lib/format";

export const metadata = { title: "Orçamentos" };

export default async function QuotesPage({ searchParams }: PageProps<"/orcamentos">) {
  const user = await requireUser();
  const sp = await searchParams;
  const status = typeof sp.status === "string" ? sp.status : "";
  const term = typeof sp.q === "string" ? sp.q.trim() : "";
  const q = schema.quotes;
  const c = schema.customers;
  const filters: SQL[] = [];
  if (user.role === "VENDAS") filters.push(eq(q.createdById, user.id));
  if (status && status in QUOTE_STATUS_LABEL) filters.push(eq(q.status, status as (typeof schema.quoteStatus.enumValues)[number]));
  if (term) filters.push(or(ilike(c.name, `%${term}%`), ilike(q.title, `%${term}%`))!);
  const rows = await db
    .select({ id: q.id, number: q.number, title: q.title, status: q.status, total: q.total, totalCost: q.totalCost, createdAt: q.createdAt, validUntil: q.validUntil, customer: c.name })
    .from(q)
    .innerJoin(c, eq(c.id, q.customerId))
    .where(filters.length ? and(...filters) : undefined)
    .orderBy(desc(q.number));

  return (
    <>
      <PageHeader title="Orçamentos" subtitle={`${rows.length} orçamento(s)`} actions={<><Link href="/orcamentos/ia" className="btn-secondary">✨ Orçamento com IA</Link><LinkButton href="/orcamentos/novo">Novo orçamento</LinkButton></>} />
      <form className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={term} placeholder="Buscar por cliente ou título" className="input max-w-xs" />
        <select name="status" defaultValue={status} className="input max-w-[12rem]">
          <option value="">Todos os status</option>
          {Object.entries(QUOTE_STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <button className="btn-secondary">Filtrar</button>
      </form>
      <div className="card overflow-x-auto">
        {rows.length === 0 ? <Empty>Nenhum orçamento encontrado.</Empty> : (
          <table className="table">
            <thead><tr><th>Nº</th><th>Cliente</th><th>Título</th><th>Data</th><th>Validade</th><th>Status</th><th className="text-right">Total</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td><Link className="font-medium text-indigo-700 hover:underline" href={`/orcamentos/${r.id}`}>{r.number}</Link></td>
                  <td>{r.customer}</td>
                  <td className="text-slate-600">{r.title}</td>
                  <td>{dateBR(r.createdAt)}</td>
                  <td>{dateBR(r.validUntil)}</td>
                  <td><StatusBadge status={r.status} /></td>
                  <td className="text-right font-medium">{money(r.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
