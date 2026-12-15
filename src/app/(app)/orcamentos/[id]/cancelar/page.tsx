import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireRole } from "@/lib/auth";
import { Badge, PageHeader } from "@/components/ui";
import { money, PRODUCTION_STATUS_COLOR, PRODUCTION_STATUS_LABEL, QUOTE_STATUS_LABEL } from "@/lib/format";
import { cancelPreview } from "@/lib/quote-cancel";
import { confirmCancel } from "./actions";

export const metadata = { title: "Cancelar pedido" };

export default async function CancelQuotePage({ params, searchParams }: PageProps<"/orcamentos/[id]/cancelar">) {
  await requireRole("ADMIN");
  const { id } = await params;
  const sp = await searchParams;
  const [q] = await db.select().from(schema.quotes).where(eq(schema.quotes.id, Number(id)));
  if (!q) notFound();
  if (q.status !== "APROVADO") redirect(`/orcamentos/${q.id}`);
  const status = ["CANCELADO", "RECUSADO", "RASCUNHO", "ENVIADO"].includes(String(sp.status)) ? String(sp.status) : "CANCELADO";
  const p = await cancelPreview(q.id);
  const opDone = p.op?.status === "ENTREGUE";
  const verb = status === "CANCELADO" ? "Cancelar" : status === "RECUSADO" ? "Marcar como recusado" : `Voltar para ${QUOTE_STATUS_LABEL[status].toLowerCase()}`;
  return (
    <>
      <PageHeader title={`${verb}: orçamento nº ${q.number}`} subtitle="Este orçamento já foi aprovado. Confira o que muda na produção, no estoque e no financeiro." />
      <form action={confirmCancel} className="card max-w-3xl space-y-5 p-6 text-sm">
        <input type="hidden" name="id" value={q.id} />
        <input type="hidden" name="status" value={status} />
        <section>
          <h2 className="mb-1 font-semibold">Produção</h2>
          {!p.op ? (
            <p className="text-slate-600">Não há ordem de produção.</p>
          ) : opDone ? (
            <p className="text-amber-800">A OP {p.op.number} já foi entregue: ela fica como está.</p>
          ) : p.op.status === "CANCELADO" ? (
            <p className="text-slate-600">A OP {p.op.number} já está cancelada.</p>
          ) : (
            <p className="text-slate-700">
              A <Link href={`/producao/${p.op.id}`} className="text-indigo-700 hover:underline">OP {p.op.number}</Link>{" "}
              (<Badge label={PRODUCTION_STATUS_LABEL[p.op.status]} color={PRODUCTION_STATUS_COLOR[p.op.status]} />) será cancelada
              {p.op.materialsIssued ? " e os insumos que já saíram voltam para o estoque." : ". Os insumos ainda não tinham sido baixados."}
            </p>
          )}
        </section>
        <section>
          <h2 className="mb-1 font-semibold">Financeiro</h2>
          <ul className="list-disc space-y-1 pl-5 text-slate-700">
            <li>{p.openReceivable > 0 ? <>Cobranças em aberto de <b>{money(p.openReceivable)}</b> serão canceladas.</> : "Não há cobranças em aberto."}</li>
            {p.payables.some((e) => e.category === "Serviços terceirizados") && <li>A conta a pagar do serviço terceirizado será cancelada (avise o terceiro).</li>}
          </ul>
        </section>
        {p.received > 0 && (
          <section className="rounded-md bg-amber-50 p-4">
            <h2 className="mb-2 font-semibold">O cliente já pagou {money(p.received)}. O que fazer?</h2>
            <label className="mb-2 flex items-start gap-2">
              <input type="radio" name="paid" value="DEVOLVER" defaultChecked className="mt-1" />
              <span><b>Devolver ao cliente</b>: cria uma conta a pagar “Devoluções” de {money(p.received)} para hoje. A comissão do parceiro ainda não paga também é cancelada.</span>
            </label>
            <label className="flex items-start gap-2">
              <input type="radio" name="paid" value="MANTER" className="mt-1" />
              <span><b>Ficar com o valor</b> (sinal retido, custo do que já foi feito ou crédito para outro pedido): nada é devolvido e a comissão do parceiro continua.</span>
            </label>
          </section>
        )}
        <label className="block">
          <span className="label">Motivo (fica nas anotações internas)</span>
          <input name="reason" className="input" placeholder="Ex.: cliente desistiu do evento" />
        </label>
        <div className="flex gap-3">
          <button className="btn-danger">{status === "CANCELADO" ? "Confirmar cancelamento" : `Confirmar: ${verb.toLowerCase()}`}</button>
          <Link href={`/orcamentos/${q.id}`} className="btn-secondary">Voltar sem mudar nada</Link>
        </div>
      </form>
    </>
  );
}
