import Link from "next/link";
import { asc, ilike, or, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { Empty, LinkButton, PageHeader } from "@/components/ui";

export const metadata = { title: "Clientes" };

export default async function CustomersPage({ searchParams }: PageProps<"/clientes">) {
  const { q } = await searchParams;
  const term = typeof q === "string" ? q.trim() : "";
  const c = schema.customers;
  const rows = await db
    .select({
      id: c.id, name: c.name, document: c.document, phone: c.phone, city: c.city, state: c.state,
      quotes: sql<number>`(select count(*)::int from quotes where quotes.customer_id = ${c.id})`,
    })
    .from(c)
    .where(term ? or(ilike(c.name, `%${term}%`), ilike(c.document, `%${term}%`), ilike(c.phone, `%${term}%`)) : undefined)
    .orderBy(asc(c.name));

  return (
    <>
      <PageHeader title="Clientes" subtitle={`${rows.length} cliente(s)`} actions={<LinkButton href="/clientes/novo">Novo cliente</LinkButton>} />
      <form className="mb-4 max-w-sm">
        <input name="q" defaultValue={term} placeholder="Buscar por nome, documento ou telefone" className="input" />
      </form>
      <div className="card overflow-x-auto">
        {rows.length === 0 ? (
          <Empty>Nenhum cliente encontrado.</Empty>
        ) : (
          <table className="table">
            <thead>
              <tr><th>Nome</th><th>CPF/CNPJ</th><th>Telefone</th><th>Cidade</th><th className="text-right">Orçamentos</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td><Link className="font-medium text-indigo-700 hover:underline" href={`/clientes/${r.id}`}>{r.name}</Link></td>
                  <td className="text-slate-600">{r.document}</td>
                  <td className="text-slate-600">{r.phone}</td>
                  <td className="text-slate-600">{[r.city, r.state].filter(Boolean).join(" / ")}</td>
                  <td className="text-right">{r.quotes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
