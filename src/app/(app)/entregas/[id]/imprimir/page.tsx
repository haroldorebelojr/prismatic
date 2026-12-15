import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { PrintButton } from "../../../orcamentos/[id]/imprimir/print-button";
import { dateBR, DELIVERY_KIND_LABEL, number } from "@/lib/format";

export const metadata = { title: "Comprovante" };

export default async function DeliveryReceipt({ params }: PageProps<"/entregas/[id]/imprimir">) {
  const { id } = await params;
  const [row] = await db
    .select({ d: schema.deliveries, c: schema.customers, op: schema.productionOrders })
    .from(schema.deliveries)
    .innerJoin(schema.customers, eq(schema.customers.id, schema.deliveries.customerId))
    .leftJoin(schema.productionOrders, eq(schema.productionOrders.id, schema.deliveries.productionOrderId))
    .where(eq(schema.deliveries.id, Number(id)));
  if (!row) notFound();
  const { d, c, op } = row;
  const [s] = await db.select().from(schema.settings);
  const items = op ? await db.select().from(schema.productionOrderItems).where(eq(schema.productionOrderItems.productionOrderId, op.id)) : [];
  const kind = DELIVERY_KIND_LABEL[d.kind];
  return (
    <div className="mx-auto max-w-3xl bg-white p-8 text-sm text-slate-900">
      <div className="mb-4 flex justify-end print:hidden"><PrintButton /></div>
      <div className="mb-6 flex items-start justify-between border-b pb-4">
        <div><div className="text-lg font-bold">{s?.companyName}</div><div className="text-xs text-slate-600">{[s?.companyDocument, s?.companyPhone, s?.companyAddress].filter(Boolean).join(" · ")}</div></div>
        <div className="text-right"><div className="text-lg font-bold">Comprovante de {kind.toLowerCase()}</div><div className="text-xs">nº {d.id}{op ? ` · OP ${op.number}` : ""}</div></div>
      </div>
      <div className="mb-6 grid grid-cols-2 gap-4">
        <div><div className="text-xs text-slate-500">Cliente</div><div className="font-medium">{c.name}</div><div>{c.document}</div></div>
        <div><div className="text-xs text-slate-500">Data</div><div className="font-medium">{dateBR(d.date)}{d.time ? ` às ${d.time}` : ""}</div></div>
        <div className="col-span-2"><div className="text-xs text-slate-500">Local</div><div>{d.address ?? "—"}</div></div>
      </div>
      {items.length > 0 && (
        <table className="mb-6 w-full border-collapse">
          <thead><tr className="border-b text-left text-xs text-slate-500"><th className="py-1">Item</th><th className="py-1 text-right">Qtd</th></tr></thead>
          <tbody>{items.map((i) => <tr key={i.id} className="border-b"><td className="py-1">{i.description}</td><td className="py-1 text-right">{number(i.quantity)}</td></tr>)}</tbody>
        </table>
      )}
      <p className="mb-10">Declaro que recebi {d.kind === "INSTALACAO" ? "e conferi a instalação d" : ""}os itens acima em perfeito estado{d.kind === "INSTALACAO" ? ", funcionando" : ""}.</p>
      <div className="grid grid-cols-2 gap-10">
        <div className="border-t pt-1 text-center text-xs">Nome legível{d.receivedBy ? `: ${d.receivedBy}` : ""}</div>
        <div className="border-t pt-1 text-center text-xs">Assinatura</div>
      </div>
      {d.notes && <p className="mt-8 text-xs text-slate-600">Obs.: {d.notes}</p>}
    </div>
  );
}
