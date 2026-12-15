import Link from "next/link";
import { Badge, Empty, PageHeader } from "@/components/ui";
import { dateBR, PRODUCTION_STATUS_COLOR, PRODUCTION_STATUS_LABEL } from "@/lib/format";
import { neighborStages } from "@/lib/production-flow";
import { moveProduction } from "../actions";
import { listOrders } from "../queries";

export const metadata = { title: "Ordens entregues" };

export default async function DeliveredPage() {
  const orders = (await listOrders(["ENTREGUE", "CANCELADO"])).sort((a, b) => b.o.number - a.o.number).slice(0, 200);
  return (
    <>
      <PageHeader title="Entregues e canceladas" actions={<Link href="/producao" className="btn-secondary">← Quadro</Link>} />
      <div className="card overflow-x-auto">
        {orders.length === 0 ? <Empty>Nenhuma ordem entregue ainda.</Empty> : (
          <table className="table">
            <thead><tr><th>OP</th><th>Cliente</th><th>Prazo</th><th>Entregue</th><th>Situação</th><th></th></tr></thead>
            <tbody>
              {orders.map(({ o, customer, hasInstall }) => {
                const { prev } = neighborStages(o.status, hasInstall);
                return (
                <tr key={o.id}>
                  <td><Link href={`/producao/${o.id}`} className="font-medium text-indigo-700 hover:underline">{o.number}</Link></td>
                  <td>{customer}<div className="text-xs text-slate-500">{o.title}</div></td>
                  <td className="text-slate-500">{dateBR(o.dueDate)}</td>
                  <td className={o.deliveredAt && o.dueDate && o.deliveredAt.toISOString().slice(0, 10) > o.dueDate ? "text-rose-700" : "text-slate-600"}>{dateBR(o.deliveredAt)}</td>
                  <td><Badge label={PRODUCTION_STATUS_LABEL[o.status]} color={PRODUCTION_STATUS_COLOR[o.status]} /></td>
                  <td className="text-right">
                    {prev && (
                      <form action={moveProduction}>
                        <input type="hidden" name="id" value={o.id} />
                        <input type="hidden" name="to" value={prev} />
                        <button className="whitespace-nowrap text-xs text-indigo-700 hover:underline">← Voltar para {PRODUCTION_STATUS_LABEL[prev]}</button>
                      </form>
                    )}
                  </td>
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
