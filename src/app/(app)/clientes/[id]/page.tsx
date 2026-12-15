import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { LinkButton, PageHeader, StatusBadge } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { dateBR, money } from "@/lib/format";
import { CustomerForm } from "../customer-form";
import { deleteCustomer } from "../actions";

export default async function CustomerPage({ params, searchParams }: PageProps<"/clientes/[id]">) {
  const { id } = await params;
  const { erro } = await searchParams;
  const [customer] = await db.select().from(schema.customers).where(eq(schema.customers.id, Number(id)));
  if (!customer) notFound();
  const user = await requireUser();
  // operador de orçamento só vê os que ele criou
  const own = user.role === "VENDAS" ? eq(schema.quotes.createdById, user.id) : undefined;
  const quotes = await db.select().from(schema.quotes).where(and(eq(schema.quotes.customerId, customer.id), own)).orderBy(desc(schema.quotes.createdAt));

  return (
    <>
      <PageHeader
        title={customer.name}
        subtitle="Dados do cliente"
        actions={<LinkButton href={`/orcamentos/novo?cliente=${customer.id}`}>Novo orçamento</LinkButton>}
      />
      {erro === "possui-orcamentos" && (
        <p className="mb-4 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Este cliente tem orçamentos e não pode ser excluído.
        </p>
      )}
      <CustomerForm customer={customer} />

      <h2 className="mb-3 mt-8 text-lg font-semibold">Orçamentos</h2>
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Nº</th><th>Título</th><th>Data</th><th>Status</th><th className="text-right">Total</th></tr></thead>
          <tbody>
            {quotes.map((q) => (
              <tr key={q.id}>
                <td><Link className="text-indigo-700 hover:underline" href={`/orcamentos/${q.id}`}>{q.number}</Link></td>
                <td>{q.title}</td>
                <td>{dateBR(q.createdAt)}</td>
                <td><StatusBadge status={q.status} /></td>
                <td className="text-right">{money(q.total)}</td>
              </tr>
            ))}
            {quotes.length === 0 && <tr><td colSpan={5} className="text-slate-500">Nenhum orçamento ainda.</td></tr>}
          </tbody>
        </table>
      </div>

      <form action={deleteCustomer} className="mt-8">
        <input type="hidden" name="id" value={customer.id} />
        <button className="btn-danger">Excluir cliente</button>
      </form>
    </>
  );
}
