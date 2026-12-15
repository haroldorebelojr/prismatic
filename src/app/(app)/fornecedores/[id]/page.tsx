import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { Badge, LinkButton, PageHeader } from "@/components/ui";
import { dateBR, money, PURCHASE_STATUS_COLOR, PURCHASE_STATUS_LABEL } from "@/lib/format";
import { SupplierForm } from "../supplier-form";
import { deleteSupplier } from "../actions";

export default async function SupplierPage({ params, searchParams }: PageProps<"/fornecedores/[id]">) {
  const { id } = await params;
  const { erro } = await searchParams;
  const [supplier] = await db.select().from(schema.suppliers).where(eq(schema.suppliers.id, Number(id)));
  if (!supplier) notFound();
  const [orders, mats] = await Promise.all([
    db.select().from(schema.purchaseOrders).where(eq(schema.purchaseOrders.supplierId, supplier.id)).orderBy(desc(schema.purchaseOrders.number)).limit(20),
    db.select({ id: schema.materials.id, name: schema.materials.name }).from(schema.materials).where(eq(schema.materials.supplierId, supplier.id)).orderBy(asc(schema.materials.name)),
  ]);
  return (
    <>
      <PageHeader title={supplier.name} subtitle="Dados do fornecedor" actions={<LinkButton href={`/compras/novo?fornecedor=${supplier.id}`}>Novo pedido de compra</LinkButton>} />
      {erro === "possui-pedidos" && <p className="mb-4 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">Este fornecedor tem pedidos de compra e não pode ser excluído. Desmarque “Ativo” para escondê-lo.</p>}
      <SupplierForm supplier={supplier} />
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="card">
          <h2 className="p-4 font-semibold">Pedidos de compra</h2>
          <ul className="divide-y divide-slate-100 text-sm">
            {orders.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-2 px-4 py-2">
                <Link href={`/compras/${o.id}`} className="text-indigo-700 hover:underline">Pedido {o.number}</Link>
                <span className="text-slate-500">{dateBR(o.createdAt)}</span>
                <Badge label={PURCHASE_STATUS_LABEL[o.status]} color={PURCHASE_STATUS_COLOR[o.status]} />
                <span className="font-medium">{money(o.total)}</span>
              </li>
            ))}
            {orders.length === 0 && <li className="px-4 py-3 text-slate-500">Nenhum pedido ainda.</li>}
          </ul>
        </div>
        <div className="card">
          <h2 className="p-4 font-semibold">Insumos com este fornecedor preferido</h2>
          <ul className="divide-y divide-slate-100 text-sm">
            {mats.map((m) => <li key={m.id} className="px-4 py-2"><Link href={`/insumos/${m.id}`} className="hover:underline">{m.name}</Link></li>)}
            {mats.length === 0 && <li className="px-4 py-3 text-slate-500">Escolha o fornecedor preferido na tela de cada insumo.</li>}
          </ul>
        </div>
      </div>
      <form action={deleteSupplier} className="mt-6"><input type="hidden" name="id" value={supplier.id} /><button className="btn-danger">Excluir fornecedor</button></form>
    </>
  );
}
