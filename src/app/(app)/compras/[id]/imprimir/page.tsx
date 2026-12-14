import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { dateBR, money, number, UNIT_LABEL } from "@/lib/format";
import { getSettings } from "../../../produtos/queries";
import { PrintButton } from "../../../orcamentos/[id]/imprimir/print-button";

export const metadata = { title: "Pedido de compra" };

export default async function PrintPurchasePage({ params }: PageProps<"/compras/[id]/imprimir">) {
  const { id } = await params;
  const [row] = await db
    .select({ p: schema.purchaseOrders, s: schema.suppliers })
    .from(schema.purchaseOrders)
    .innerJoin(schema.suppliers, eq(schema.suppliers.id, schema.purchaseOrders.supplierId))
    .where(eq(schema.purchaseOrders.id, Number(id)));
  if (!row) notFound();
  const { p, s } = row;
  const [items, cfg] = await Promise.all([
    db
      .select({ i: schema.purchaseOrderItems, name: schema.materials.name, unit: schema.materials.unit, sku: schema.materials.sku })
      .from(schema.purchaseOrderItems)
      .innerJoin(schema.materials, eq(schema.materials.id, schema.purchaseOrderItems.materialId))
      .where(eq(schema.purchaseOrderItems.purchaseOrderId, p.id))
      .orderBy(schema.purchaseOrderItems.id),
    getSettings(),
  ]);
  return (
    <>
      <div className="mb-4 flex gap-2 print:hidden">
        <Link href={`/compras/${p.id}`} className="btn-secondary">← Voltar</Link>
        <PrintButton />
      </div>
      <article className="mx-auto max-w-3xl bg-white p-10 text-sm shadow print:max-w-none print:p-0 print:shadow-none">
        <header className="mb-6 flex items-start justify-between border-b-4 border-indigo-600 pb-4">
          <div>
            <div className="text-xl font-bold">{cfg.companyName}</div>
            <div className="text-slate-500">{[cfg.companyDocument && `CNPJ ${cfg.companyDocument}`, cfg.companyPhone, cfg.companyEmail].filter(Boolean).join(" · ")}</div>
          </div>
          <div className="text-right">
            <div className="text-lg font-semibold">Pedido de compra nº {p.number}</div>
            <div className="text-slate-500">{dateBR(p.sentAt ?? p.createdAt)}</div>
          </div>
        </header>
        <section className="mb-6">
          <div className="text-xs uppercase text-slate-500">Fornecedor</div>
          <div className="font-medium">{s.name}</div>
          <div className="text-slate-600">{[s.document, s.contactName, s.phone, s.email].filter(Boolean).join(" · ")}</div>
        </section>
        <table className="table mb-6">
          <thead><tr><th>Item</th><th className="text-right">Quantidade</th><th className="text-right">Preço un.</th><th className="text-right">Total</th></tr></thead>
          <tbody>
            {items.map(({ i, name, unit, sku }) => (
              <tr key={i.id}>
                <td>{name}{sku && <span className="ml-2 text-xs text-slate-400">{sku}</span>}</td>
                <td className="text-right">{number(i.quantity)} {UNIT_LABEL[unit]}</td>
                <td className="text-right">{money(i.unitCost)}</td>
                <td className="text-right">{money(Number(i.quantity) * Number(i.unitCost))}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            {Number(p.freight) > 0 && <tr><td colSpan={3} className="text-right">Frete</td><td className="text-right">{money(p.freight)}</td></tr>}
            <tr><td colSpan={3} className="text-right font-semibold">Total</td><td className="text-right font-semibold">{money(p.total)}</td></tr>
          </tfoot>
        </table>
        {p.expectedDate && <p className="mb-2"><span className="text-slate-500">Entrega esperada:</span> {dateBR(p.expectedDate)}</p>}
        {p.notes && <p className="whitespace-pre-line">{p.notes}</p>}
      </article>
    </>
  );
}
