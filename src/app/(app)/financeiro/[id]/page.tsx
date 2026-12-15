import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { Badge, PageHeader } from "@/components/ui";
import { PAYMENT_METHODS } from "@/lib/finance";
import { dateBR, ENTRY_STATUS_COLOR, ENTRY_STATUS_LABEL, money, todayISO } from "@/lib/format";
import { cancelEntry, undoPayment, updateEntry } from "../actions";
import { PayForm } from "./pay-form";

export default async function EntryPage({ params }: PageProps<"/financeiro/[id]">) {
  const { id } = await params;
  const fe = schema.financialEntries;
  const [row] = await db
    .select({ e: fe, customer: schema.customers.name, supplier: schema.suppliers.name, employee: schema.employees.name, quote: schema.quotes.number, po: schema.purchaseOrders.number })
    .from(fe)
    .leftJoin(schema.customers, eq(schema.customers.id, fe.customerId))
    .leftJoin(schema.suppliers, eq(schema.suppliers.id, fe.supplierId))
    .leftJoin(schema.employees, eq(schema.employees.id, fe.employeeId))
    .leftJoin(schema.quotes, eq(schema.quotes.id, fe.quoteId))
    .leftJoin(schema.purchaseOrders, eq(schema.purchaseOrders.id, fe.purchaseOrderId))
    .where(eq(fe.id, Number(id)));
  if (!row) notFound();
  const { e } = row;
  const [payments, accounts] = await Promise.all([
    db
      .select({ p: schema.financialPayments, account: schema.financialAccounts.name })
      .from(schema.financialPayments)
      .innerJoin(schema.financialAccounts, eq(schema.financialAccounts.id, schema.financialPayments.accountId))
      .where(eq(schema.financialPayments.entryId, e.id))
      .orderBy(asc(schema.financialPayments.date)),
    db.select({ id: schema.financialAccounts.id, name: schema.financialAccounts.name }).from(schema.financialAccounts).where(eq(schema.financialAccounts.active, true)).orderBy(schema.financialAccounts.id),
  ]);
  const open = Number(e.amount) - Number(e.paidAmount);
  const receive = e.type === "RECEBER";
  const today = todayISO();
  const late = ["ABERTO", "PARCIAL"].includes(e.status) && e.dueDate < today;
  return (
    <>
      <PageHeader
        title={e.description}
        subtitle={<><Badge label={late ? `${ENTRY_STATUS_LABEL[e.status]} · vencido` : ENTRY_STATUS_LABEL[e.status]} color={late ? "bg-rose-100 text-rose-800" : ENTRY_STATUS_COLOR[e.status]} /> <span className="ml-2">{receive ? "Conta a receber" : "Conta a pagar"} · {e.category}</span></>}
        actions={<Link href={`/financeiro/titulos?tipo=${e.type}`} className="btn-secondary">← {receive ? "A receber" : "A pagar"}</Link>}
      />
      <div className="mb-6 grid gap-4 text-sm md:grid-cols-4">
        <div className="card p-4"><div className="text-xs text-slate-500">Valor</div><div className="text-lg font-semibold">{money(e.amount)}</div></div>
        <div className="card p-4"><div className="text-xs text-slate-500">{receive ? "Recebido" : "Pago"}</div><div className="text-lg font-semibold">{money(e.paidAmount)}</div></div>
        <div className="card p-4"><div className="text-xs text-slate-500">Falta</div><div className="text-lg font-semibold">{e.status === "CANCELADO" ? "—" : money(open)}</div></div>
        <div className="card p-4"><div className="text-xs text-slate-500">Vencimento</div><div className={`text-lg font-semibold ${late ? "text-rose-700" : ""}`}>{dateBR(e.dueDate)}</div></div>
      </div>
      <div className="card mb-6 flex flex-wrap gap-x-6 gap-y-1 p-4 text-sm">
        {row.customer && <span><span className="text-slate-500">Cliente:</span> <Link href={`/clientes/${e.customerId}`} className="text-indigo-700 hover:underline">{row.customer}</Link></span>}
        {row.supplier && <span><span className="text-slate-500">Fornecedor:</span> <Link href={`/fornecedores/${e.supplierId}`} className="text-indigo-700 hover:underline">{row.supplier}</Link></span>}
        {row.employee && <span><span className="text-slate-500">Funcionário:</span> <Link href={`/rh/${e.employeeId}`} className="text-indigo-700 hover:underline">{row.employee}</Link></span>}
        {row.quote && <span><span className="text-slate-500">Orçamento:</span> <Link href={`/orcamentos/${e.quoteId}`} className="text-indigo-700 hover:underline">{row.quote}</Link></span>}
        {row.po && <span><span className="text-slate-500">Compra:</span> <Link href={`/compras/${e.purchaseOrderId}`} className="text-indigo-700 hover:underline">{row.po}</Link></span>}
        {e.installments > 1 && <span><span className="text-slate-500">Parcela:</span> {e.installment}/{e.installments}</span>}
        {e.notes && <span className="text-slate-600">{e.notes}</span>}
      </div>
      {["ABERTO", "PARCIAL"].includes(e.status) && <div className="mb-6"><PayForm id={e.id} open={open} today={today} accounts={accounts} receive={receive} /></div>}
      <div className="card mb-6 overflow-x-auto">
        <h2 className="p-4 font-semibold">{receive ? "Recebimentos" : "Pagamentos"}</h2>
        <table className="table">
          <thead><tr><th>Data</th><th>Conta</th><th>Forma</th><th className="text-right">Valor</th><th></th></tr></thead>
          <tbody>
            {payments.map(({ p, account }) => (
              <tr key={p.id}>
                <td>{dateBR(p.date)}</td><td>{account}</td><td>{PAYMENT_METHODS[p.method] ?? p.method}</td><td className="text-right font-medium">{money(p.amount)}</td>
                <td className="text-right"><form action={undoPayment}><input type="hidden" name="paymentId" value={p.id} /><button className="text-xs text-rose-700 hover:underline">desfazer</button></form></td>
              </tr>
            ))}
            {payments.length === 0 && <tr><td colSpan={5} className="text-slate-500">Nenhum ainda.</td></tr>}
          </tbody>
        </table>
      </div>
      {e.status === "ABERTO" && (
        <>
          <form action={updateEntry} className="card mb-6 grid gap-4 p-6 md:grid-cols-6">
            <input type="hidden" name="id" value={e.id} />
            <h2 className="font-semibold md:col-span-6">Editar</h2>
            <label className="md:col-span-3"><span className="label">Descrição</span><input name="description" defaultValue={e.description} className="input" /></label>
            <label className="md:col-span-1"><span className="label">Valor</span><input name="amount" inputMode="decimal" defaultValue={String(Number(e.amount)).replace(".", ",")} className="input" /></label>
            <label className="md:col-span-2"><span className="label">Vencimento</span><input type="date" name="dueDate" defaultValue={e.dueDate} className="input" /></label>
            <label className="md:col-span-2"><span className="label">Categoria</span><input name="category" defaultValue={e.category} className="input" /></label>
            <label className="md:col-span-4"><span className="label">Observações</span><input name="notes" defaultValue={e.notes ?? ""} className="input" /></label>
            <div className="md:col-span-6"><button className="btn-secondary">Salvar alterações</button></div>
          </form>
          <form action={cancelEntry}><input type="hidden" name="id" value={e.id} /><button className="btn-danger">Cancelar este título</button></form>
        </>
      )}
    </>
  );
}
