import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { Badge, Empty, LinkButton, PageHeader } from "@/components/ui";
import { dateBR, money, PURCHASE_STATUS_COLOR, PURCHASE_STATUS_LABEL, todayISO } from "@/lib/format";

export const metadata = { title: "Compras" };

export default async function PurchasesPage({ searchParams }: PageProps<"/compras">) {
  const sp = await searchParams;
  const status = typeof sp.status === "string" && sp.status in PURCHASE_STATUS_LABEL ? sp.status : "";
  const p = schema.purchaseOrders;
  const rows = await db
    .select({ p, supplier: schema.suppliers.name })
    .from(p)
    .innerJoin(schema.suppliers, eq(schema.suppliers.id, p.supplierId))
    .where(status ? eq(p.status, status as "RASCUNHO") : undefined)
    .orderBy(desc(p.number))
    .limit(200);
  const today = todayISO();
  return (
    <>
      <PageHeader
        title="Compras"
        subtitle="Pedidos aos fornecedores. Ao receber, o insumo entra no estoque e o custo é atualizado."
        actions={<><Link href="/compras/ia" className="btn-secondary">✨ Agente de compras</Link><LinkButton href="/compras/sugestao">Sugestão de compra</LinkButton><Link href="/compras/novo" className="btn-secondary">Novo pedido</Link></>}
      />
      <div className="mb-4 flex flex-wrap gap-2 text-sm">
        {["", "RASCUNHO", "ENVIADO", "PARCIAL", "RECEBIDO", "CANCELADO"].map((s) => (
          <Link key={s} href={s ? `/compras?status=${s}` : "/compras"} className={`rounded-full px-3 py-1 ${status === s ? "bg-indigo-600 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}>
            {s ? PURCHASE_STATUS_LABEL[s] : "Todos"}
          </Link>
        ))}
      </div>
      <div className="card overflow-x-auto">
        {rows.length === 0 ? (
          <Empty>Nenhum pedido de compra.</Empty>
        ) : (
          <table className="table">
            <thead><tr><th>Pedido</th><th>Fornecedor</th><th>Criado</th><th>Previsão</th><th>Situação</th><th className="text-right">Total</th></tr></thead>
            <tbody>
              {rows.map(({ p: r, supplier }) => {
                const late = r.expectedDate && r.expectedDate < today && ["ENVIADO", "PARCIAL"].includes(r.status);
                return (
                  <tr key={r.id}>
                    <td><Link href={`/compras/${r.id}`} className="font-medium text-indigo-700 hover:underline">{r.number}</Link></td>
                    <td>{supplier}</td>
                    <td className="text-slate-500">{dateBR(r.createdAt)}</td>
                    <td className={late ? "font-medium text-rose-700" : "text-slate-500"}>{dateBR(r.expectedDate)}{late ? " · atrasado" : ""}</td>
                    <td><Badge label={PURCHASE_STATUS_LABEL[r.status]} color={PURCHASE_STATUS_COLOR[r.status]} /></td>
                    <td className="text-right font-medium">{money(r.total)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
