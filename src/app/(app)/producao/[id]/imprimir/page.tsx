import Link from "next/link";
import { notFound } from "next/navigation";
import { dateBR, number, PRODUCT_TYPE_LABEL, PRODUCTION_FLOW, UNIT_LABEL } from "@/lib/format";
import { getSettings } from "../../../produtos/queries";
import { PrintButton } from "../../../orcamentos/[id]/imprimir/print-button";
import { listOrders } from "../../queries";
import { attachmentsFor } from "@/components/attachments";
import { isImage } from "@/lib/uploads";

export const metadata = { title: "Ficha de produção" };

export default async function PrintProductionPage({ params }: PageProps<"/producao/[id]/imprimir">) {
  const { id } = await params;
  const order = (await listOrders([...PRODUCTION_FLOW, "CANCELADO"])).find((x) => x.o.id === Number(id));
  if (!order) notFound();
  const { o, customer, quoteNumber, items, requirements } = order;
  const cfg = await getSettings();
  const files = o.quoteId ? await attachmentsFor(o.quoteId) : [];
  return (
    <>
      <div className="mb-4 flex gap-2 print:hidden">
        <Link href={`/producao/${o.id}`} className="btn-secondary">← Voltar</Link>
        <PrintButton />
      </div>
      <article className="mx-auto max-w-3xl bg-white p-10 text-sm shadow print:max-w-none print:p-0 print:shadow-none">
        <header className="mb-6 flex items-start justify-between border-b-4 border-slate-800 pb-4">
          <div>
            <div className="text-xs uppercase text-slate-500">{cfg.companyName}</div>
            <div className="text-2xl font-bold">OP {o.number}</div>
            <div className="text-slate-600">{customer}{quoteNumber ? ` · orçamento ${quoteNumber}` : ""}</div>
          </div>
          <div className="text-right">
            <div className="text-xs uppercase text-slate-500">Entregar até</div>
            <div className="text-2xl font-bold">{dateBR(o.dueDate) || "—"}</div>
            {o.priority > 0 && <div className="font-bold text-rose-700">URGENTE</div>}
          </div>
        </header>
        {o.title && <h1 className="mb-4 text-lg font-semibold">{o.title}</h1>}
        <ol className="mb-6 space-y-3">
          {items.map((it, i) => (
            <li key={it.id} className="rounded border border-slate-300 p-3">
              <div className="flex items-start justify-between gap-4">
                <div className="font-semibold">{i + 1}. {it.description}</div>
                <div className="whitespace-nowrap font-semibold">{number(it.quantity)} un</div>
              </div>
              <div className="text-xs text-slate-500">{PRODUCT_TYPE_LABEL[it.type]}</div>
              {it.specs.length > 0 && (
                <div className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-3">
                  {it.specs.map((s) => <div key={s.label}><span className="text-slate-500">{s.label}:</span> <b>{s.value}</b></div>)}
                </div>
              )}
              <div className="mt-2 flex gap-6 text-xs text-slate-500"><span>☐ cortado</span><span>☐ montado</span><span>☐ testado</span><span>☐ embalado</span></div>
            </li>
          ))}
        </ol>
        {requirements.length > 0 && (
          <>
            <h2 className="mb-2 font-semibold">Separar do estoque</h2>
            <table className="table mb-6">
              <tbody>
                {requirements.map((r) => (
                  <tr key={r.materialId}><td>☐ {r.name}</td><td className="text-right">{number(r.quantity)} {UNIT_LABEL[r.unit]}</td></tr>
                ))}
              </tbody>
            </table>
          </>
        )}
        {o.notes && <div className="mb-6 whitespace-pre-line rounded bg-slate-50 p-3"><b>Observações:</b> {o.notes}</div>}
        {files.length > 0 && (
          <div className="mb-6">
            <h2 className="mb-2 font-semibold">Projeto do cliente</h2>
            <div className="grid grid-cols-2 gap-3">
              {files.filter((f) => isImage(f.mime)).map((f) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={f.id} src={`/api/anexos/${f.id}`} alt={f.fileName} className="max-h-72 w-full break-inside-avoid border border-slate-200 object-contain" />
              ))}
            </div>
            {files.some((f) => !isImage(f.mime)) && <p className="mt-2 text-xs">Outros arquivos no sistema: {files.filter((f) => !isImage(f.mime)).map((f) => f.fileName).join(", ")}</p>}
          </div>
        )}
        <footer className="mt-10 grid grid-cols-2 gap-10 text-xs text-slate-500">
          <div className="border-t border-slate-400 pt-1">Responsável pela produção</div>
          <div className="border-t border-slate-400 pt-1">Conferido / data</div>
        </footer>
      </article>
    </>
  );
}
