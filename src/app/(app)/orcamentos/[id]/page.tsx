import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { PageHeader, StatusBadge } from "@/components/ui";
import { dateBR, money, number, PRODUCT_TYPE_LABEL, QUOTE_STATUS_LABEL, UNIT_LABEL } from "@/lib/format";
import { deleteQuote, duplicateQuote, setQuoteStatus } from "../actions";
import { createFromQuote } from "../../producao/actions";
import { Badge } from "@/components/ui";
import { ENTRY_STATUS_COLOR, ENTRY_STATUS_LABEL, PRODUCTION_STATUS_COLOR, PRODUCTION_STATUS_LABEL } from "@/lib/format";
import { customerFiscalGaps, productFiscalGaps } from "@/lib/fiscal";
import { inArray } from "drizzle-orm";
import { Attachments } from "@/components/attachments";
import { requireUser } from "@/lib/auth";
import { canSeeQuote, seesCosts } from "@/lib/permissions";

export default async function QuotePage({ params }: PageProps<"/orcamentos/[id]">) {
  const user = await requireUser();
  const costs = seesCosts(user.role);
  const { id } = await params;
  const [row] = await db
    .select({ q: schema.quotes, c: schema.customers })
    .from(schema.quotes)
    .innerJoin(schema.customers, eq(schema.customers.id, schema.quotes.customerId))
    .where(eq(schema.quotes.id, Number(id)));
  if (!row) notFound();
  const { q, c } = row;
  if (!canSeeQuote(user, q)) notFound();
  // operador não mexe em orçamento aprovado ou cancelado
  const locked = !costs && ["APROVADO", "CANCELADO"].includes(q.status);
  const items = await db.select().from(schema.quoteItems).where(eq(schema.quoteItems.quoteId, q.id)).orderBy(asc(schema.quoteItems.position));
  const profit = Number(q.total) - Number(q.totalCost);
  const [partner] = q.partnerId ? await db.select().from(schema.partners).where(eq(schema.partners.id, q.partnerId)) : [];
  const [op] = await db.select().from(schema.productionOrders).where(eq(schema.productionOrders.quoteId, q.id));
  const receivables = await db.select().from(schema.financialEntries).where(eq(schema.financialEntries.quoteId, q.id)).orderBy(asc(schema.financialEntries.dueDate));
  const productIds = [...new Set(items.map((i) => i.productId).filter((x): x is number => x != null))];
  const products = productIds.length ? await db.select().from(schema.products).where(inArray(schema.products.id, productIds)) : [];
  const fiscalGaps = [
    ...customerFiscalGaps(c).map((g) => ({ label: `Cliente: ${g}`, href: `/clientes/${c.id}` })),
    ...products.flatMap((p) => productFiscalGaps(p).map((g) => ({ label: `${p.name}: ${g}`, href: `/produtos/${p.id}` }))),
  ];

  return (
    <>
      <PageHeader
        title={`Orçamento nº ${q.number}`}
        subtitle={<><StatusBadge status={q.status} /> <span className="ml-2">{q.title}</span></>}
        actions={
          <>
            <Link href={`/orcamentos/${q.id}/imprimir`} className="btn-secondary">Imprimir / PDF</Link>
            <Link href={`/orcamentos/${q.id}/email`} className="btn-primary">Enviar por e-mail</Link>
            {!locked && <Link href={`/orcamentos/${q.id}/editar`} className="btn-primary">Editar</Link>}
          </>
        }
      />

      {op ? (
        <div className="card mb-6 flex flex-wrap items-center gap-3 p-4 text-sm">
          <span className="text-slate-500">Produção:</span>
          {costs ? <Link href={`/producao/${op.id}`} className="font-medium text-indigo-700 hover:underline">Ordem de produção {op.number}</Link> : <span className="font-medium">Ordem de produção {op.number}</span>}
          <Badge label={PRODUCTION_STATUS_LABEL[op.status]} color={PRODUCTION_STATUS_COLOR[op.status]} />
        </div>
      ) : q.status === "APROVADO" && costs ? (
        <form action={createFromQuote} className="card mb-6 flex items-center gap-3 p-4 text-sm">
          <input type="hidden" name="quoteId" value={q.id} />
          <span className="text-slate-500">Aprovado, sem ordem de produção.</span>
          <button className="btn-primary">Gerar ordem de produção</button>
        </form>
      ) : null}

      {receivables.length > 0 && (
        <div className="card mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 p-4 text-sm">
          <span className="text-slate-500">A receber:</span>
          {receivables.map((r) => (
            <Link key={r.id} href={`/financeiro/${r.id}`} className="flex items-center gap-2 hover:underline">
              {money(r.amount)} em {dateBR(r.dueDate)} <Badge label={ENTRY_STATUS_LABEL[r.status]} color={ENTRY_STATUS_COLOR[r.status]} />
            </Link>
          ))}
        </div>
      )}

      {q.status === "APROVADO" && (
        <div className={`card mb-6 p-4 text-sm ${fiscalGaps.length ? "border-amber-200 bg-amber-50" : "border-emerald-200 bg-emerald-50"}`}>
          {fiscalGaps.length ? (
            <>
              <span className="font-medium text-amber-900">Para emitir a nota falta: </span>
              {fiscalGaps.map((g, i) => <span key={g.label}>{i ? ", " : ""}<Link href={g.href} className="text-indigo-700 hover:underline">{g.label}</Link></span>)}
            </>
          ) : (
            <span className="text-emerald-800">Dados fiscais completos: pronto para emitir a nota quando a emissão estiver ligada.</span>
          )}
        </div>
      )}

      <Attachments quoteId={q.id} />

      <div className="mb-6 grid gap-4 md:grid-cols-4">
        <div className="card p-4"><div className="text-xs text-slate-500">Cliente</div><Link href={`/clientes/${c.id}`} className="font-medium text-indigo-700 hover:underline">{c.name}</Link></div>
        <div className="card p-4"><div className="text-xs text-slate-500">Total</div><div className="text-lg font-semibold">{money(q.total)}</div></div>
        {costs && <div className="card p-4"><div className="text-xs text-slate-500">Custo estimado</div><div className="text-lg font-semibold">{money(q.totalCost)}</div></div>}
        {costs && <div className="card p-4"><div className="text-xs text-slate-500">Resultado bruto</div><div className={`text-lg font-semibold ${profit < 0 ? "text-rose-700" : "text-emerald-700"}`}>{money(profit)}</div></div>}
      </div>

      <div className="card mb-6 overflow-x-auto">
        <table className="table">
          <thead><tr><th>Item</th><th>Tipo</th><th>Medidas</th><th className="text-right">Qtd</th>{costs && <th className="text-right">Custo un.</th>}<th className="text-right">Preço un.</th><th className="text-right">Total</th></tr></thead>
          <tbody>
            {items.map((it) => (
              <tr key={it.id}>
                <td>
                  <div className="font-medium">{it.description}</div>
                  {costs && <details className="text-xs text-slate-500">
                    <summary className="cursor-pointer">Insumos e tempos</summary>
                    <ul className="mt-1 space-y-0.5">
                      {it.materials.map((m, i) => <li key={i}>{m.name}: {number(m.consumption)} {UNIT_LABEL[m.unit]} × {money(m.unitCost)} = {money(m.cost)}</li>)}
                      <li>Máquina: {number(it.machineMinutes)} min · Mão de obra: {number(it.laborMinutes)} min · Margem: {number(it.marginPercent)}%</li>
                      {Number(it.extraCost) > 0 && <li>Custos extras: {money(it.extraCost)}</li>}
                      {Number(it.passThroughCost) > 0 && <li>Repasse (equipamento e taxas): {money(it.passThroughCost)} com margem de {number(it.passThroughMarginPercent)}%</li>}
                    </ul>
                  </details>}
                </td>
                <td className="text-slate-600">{PRODUCT_TYPE_LABEL[it.type]}</td>
                <td className="whitespace-nowrap text-slate-600">
                  {Number(it.widthCm) > 0 && `${number(it.widthCm)} × ${number(it.heightCm)} cm`}
                  {Number(it.linearM) > 0 && <div>{number(it.linearM)} m lineares</div>}
                </td>
                <td className="text-right">{number(it.quantity)}</td>
                {costs && <td className="text-right text-slate-500">{money(it.unitCost)}</td>}
                <td className="text-right">{money(it.unitPrice)}</td>
                <td className="text-right font-medium">{money(it.totalPrice)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="text-sm">
            <tr><td colSpan={costs ? 6 : 5} className="text-right">Subtotal</td><td className="text-right">{money(q.subtotal)}</td></tr>
            {Number(q.discount) > 0 && <tr><td colSpan={costs ? 6 : 5} className="text-right">Desconto</td><td className="text-right">− {money(q.discount)}</td></tr>}
            <tr><td colSpan={costs ? 6 : 5} className="text-right font-semibold">Total</td><td className="text-right font-semibold">{money(q.total)}</td></tr>
          </tfoot>
        </table>
      </div>

      <div className="mb-6 grid gap-4 text-sm md:grid-cols-3">
        <div className="card p-4"><span className="text-slate-500">Criado em</span> {dateBR(q.createdAt)}</div>
        <div className="card p-4"><span className="text-slate-500">Válido até</span> {dateBR(q.validUntil) || "—"}</div>
        <div className="card p-4"><span className="text-slate-500">Prazo</span> {q.deliveryDays ? `${q.deliveryDays} dias úteis` : "—"}</div>
      </div>
      {partner && (
        <div className="card mb-6 p-4 text-sm">
          <span className="text-slate-500">Indicado por</span>{" "}
          {costs ? <Link href={`/parceiros/${partner.id}`} className="font-medium text-indigo-700 hover:underline">{partner.name}</Link> : <span className="font-medium">{partner.name}</span>}
          {partner.kind ? ` (${partner.kind})` : ""}
          {costs && <> · comissão de {number(q.partnerCommissionPercent)}% = <b>{money((Number(q.total) * Number(q.partnerCommissionPercent)) / 100)}</b>, paga à medida que o cliente pagar</>}
        </div>
      )}
      {q.notes && <div className="card mb-6 whitespace-pre-line p-4 text-sm"><div className="mb-1 text-xs text-slate-500">Observações para o cliente</div>{q.notes}</div>}
      {q.internalNotes && <div className="card mb-6 whitespace-pre-line border-amber-200 bg-amber-50/50 p-4 text-sm"><div className="mb-1 text-xs text-amber-700">Anotações internas (não saem para o cliente)</div>{q.internalNotes}</div>}

      <div className="card flex flex-wrap items-center gap-2 p-4">
        <span className="mr-2 text-sm text-slate-500">Mudar status:</span>
        {locked && <span className="text-sm text-slate-500">Orçamento {QUOTE_STATUS_LABEL[q.status].toLowerCase()}: só um gestor pode mudar o status.</span>}
        {!locked && (["ENVIADO", "APROVADO", "RECUSADO", "CANCELADO", "RASCUNHO"] as const).filter((s) => s !== q.status).map((s) => (
          <form key={s} action={setQuoteStatus}>
            <input type="hidden" name="id" value={q.id} />
            <input type="hidden" name="status" value={s} />
            <button className={s === "APROVADO" ? "btn-primary" : "btn-secondary"}>{QUOTE_STATUS_LABEL[s]}</button>
          </form>
        ))}
        <span className="flex-1" />
        <form action={duplicateQuote}><input type="hidden" name="id" value={q.id} /><button className="btn-secondary">Duplicar</button></form>
        {costs && <form action={deleteQuote}><input type="hidden" name="id" value={q.id} /><button className="btn-danger">Excluir</button></form>}
      </div>
    </>
  );
}
