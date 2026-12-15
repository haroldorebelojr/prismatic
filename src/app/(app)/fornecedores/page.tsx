import Link from "next/link";
import { asc, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { Empty, LinkButton, PageHeader } from "@/components/ui";

export const metadata = { title: "Fornecedores" };

export default async function SuppliersPage() {
  const s = schema.suppliers;
  const rows = await db
    .select({ s, materials: sql<number>`(select count(*)::int from materials m where m.supplier_id = ${s.id})` })
    .from(s)
    .orderBy(asc(s.name));
  return (
    <>
      <PageHeader title="Fornecedores" subtitle="Quem vende os seus insumos. O fornecedor preferido de cada insumo é usado na sugestão de compra." actions={<LinkButton href="/fornecedores/novo">Novo fornecedor</LinkButton>} />
      <div className="card overflow-x-auto">
        {rows.length === 0 ? (
          <Empty>Nenhum fornecedor cadastrado.</Empty>
        ) : (
          <table className="table">
            <thead><tr><th>Fornecedor</th><th>O que vende</th><th>Contato</th><th className="text-right">Prazo</th><th className="text-right">Insumos</th></tr></thead>
            <tbody>
              {rows.map(({ s: r, materials }) => (
                <tr key={r.id} className={r.active ? "" : "opacity-50"}>
                  <td><Link href={`/fornecedores/${r.id}`} className="font-medium text-indigo-700 hover:underline">{r.name}</Link><div className="text-xs text-slate-500">{r.city}</div></td>
                  <td className="text-slate-600">{r.supplies}</td>
                  <td className="text-slate-600">{r.contactName}<div className="text-xs">{r.phone}</div></td>
                  <td className="text-right">{r.leadTimeDays} dias</td>
                  <td className="text-right">{materials}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
