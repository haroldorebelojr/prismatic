import Link from "next/link";
import { Badge, PageHeader } from "@/components/ui";
import { dateBR, PRODUCTION_FLOW, PRODUCTION_STATUS_COLOR, PRODUCTION_STATUS_LABEL, todayISO } from "@/lib/format";
import { neighborStages } from "@/lib/production-flow";
import { moveProduction } from "./actions";
import { listOrders } from "./queries";

export const metadata = { title: "Produção" };

const COLUMNS = PRODUCTION_FLOW.filter((s) => s !== "ENTREGUE");

export default async function ProductionBoard() {
  const orders = await listOrders([...COLUMNS]);
  const today = todayISO();
  const late = orders.filter((o) => o.o.dueDate && o.o.dueDate < today).length;
  return (
    <>
      <PageHeader
        title="Produção"
        subtitle={`${orders.length} ordem(ns) em andamento${late ? ` · ${late} atrasada(s)` : ""}. Orçamento aprovado vira ordem de produção sozinho.`}
        actions={<Link href="/producao/entregues" className="btn-secondary">Entregues e canceladas</Link>}
      />
      <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-5">
        {COLUMNS.map((col) => {
          const list = orders
            .filter((o) => o.o.status === col)
            .sort((a, b) => b.o.priority - a.o.priority || (a.o.dueDate ?? "9999").localeCompare(b.o.dueDate ?? "9999"));
          return (
            <section key={col} className="rounded-lg bg-slate-100 p-2">
              <h2 className="mb-2 flex items-center justify-between px-1 text-sm font-semibold text-slate-700">
                {PRODUCTION_STATUS_LABEL[col]} <span className="rounded-full bg-white px-2 text-xs text-slate-500">{list.length}</span>
              </h2>
              <div className="space-y-2">
                {list.map(({ o, customer, items, short, hasInstall }) => {
                  const isLate = o.dueDate && o.dueDate < today;
                  const { prev, next } = neighborStages(col, hasInstall);
                  return (
                    <article key={o.id} className={`card p-3 text-sm ${o.priority ? "ring-2 ring-amber-400" : ""}`}>
                      <div className="flex items-start justify-between gap-2">
                        <Link href={`/producao/${o.id}`} className="whitespace-nowrap font-semibold text-indigo-700 hover:underline">OP {o.number}</Link>
                        {o.dueDate && <span className={`text-right text-xs ${isLate ? "font-semibold text-rose-700" : "text-slate-500"}`}>{isLate ? "atrasada · " : ""}{dateBR(o.dueDate)}</span>}
                      </div>
                      <div className="font-medium">{customer}</div>
                      <div className="text-xs text-slate-500">{o.title || items[0]?.description}</div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        <Badge label={`${items.filter((i) => i.done).length}/${items.length} itens`} />
                        {short.length > 0 && <Badge label="falta insumo" color="bg-rose-100 text-rose-800" />}
                        {o.priority > 0 && <Badge label="urgente" color="bg-amber-100 text-amber-800" />}
                      </div>
                      <div className="mt-2 flex gap-1">
                        {prev && (
                          <form action={moveProduction}>
                            <input type="hidden" name="id" value={o.id} />
                            <input type="hidden" name="to" value={prev} />
                            <button title={`Voltar para ${PRODUCTION_STATUS_LABEL[prev]}`} aria-label={`Voltar OP ${o.number} para ${PRODUCTION_STATUS_LABEL[prev]}`} className="rounded-md bg-slate-50 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200">← Voltar</button>
                          </form>
                        )}
                        {next && (
                          <form action={moveProduction} className="min-w-0 flex-1">
                            <input type="hidden" name="id" value={o.id} />
                            <input type="hidden" name="to" value={next} />
                            <button className="w-full rounded-md bg-slate-50 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-50">→ {PRODUCTION_STATUS_LABEL[next]}</button>
                          </form>
                        )}
                      </div>
                    </article>
                  );
                })}
                {list.length === 0 && <p className="px-1 py-3 text-xs text-slate-400">Nada aqui.</p>}
              </div>
            </section>
          );
        })}
      </div>
      <p className="mt-4 text-xs text-slate-500">
        Ao passar para <Badge label={PRODUCTION_STATUS_LABEL.PRODUCAO} color={PRODUCTION_STATUS_COLOR.PRODUCAO} /> o sistema dá baixa dos insumos no estoque. Voltar para <Badge label={PRODUCTION_STATUS_LABEL.AGUARDANDO} color={PRODUCTION_STATUS_COLOR.AGUARDANDO} /> ou cancelar a ordem devolve o que foi baixado.
      </p>
    </>
  );
}
