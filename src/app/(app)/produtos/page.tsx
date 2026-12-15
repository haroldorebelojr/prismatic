import Link from "next/link";
import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { Empty, LinkButton, PageHeader } from "@/components/ui";
import { PRODUCT_TYPE_LABEL } from "@/lib/format";

export const metadata = { title: "Produtos" };

export default async function ProductsPage() {
  const rows = await db.select().from(schema.products).orderBy(asc(schema.products.type), asc(schema.products.name));
  return (
    <>
      <PageHeader
        title="Produtos"
        subtitle="Modelos que dizem quais insumos e quanto tempo cada tipo de trabalho consome."
        actions={<LinkButton href="/produtos/novo">Novo produto</LinkButton>}
      />
      <div className="card overflow-x-auto">
        {rows.length === 0 ? <Empty>Nenhum produto cadastrado.</Empty> : (
          <table className="table">
            <thead><tr><th>Produto</th><th>Tipo</th><th className="text-right">Insumos</th><th>Descrição</th></tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className={p.active ? "" : "opacity-50"}>
                  <td><Link className="font-medium text-indigo-700 hover:underline" href={`/produtos/${p.id}`}>{p.name}</Link></td>
                  <td>{PRODUCT_TYPE_LABEL[p.type]}</td>
                  <td className="text-right">{p.materials.length}</td>
                  <td className="max-w-md text-slate-500">{p.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
