import Link from "next/link";
import { and, asc, desc, eq, gte, inArray, lt, type SQL } from "drizzle-orm";
import { addMonths } from "@/lib/finance";
import { db, schema } from "@/db";
import { Badge, Empty, LinkButton, PageHeader } from "@/components/ui";
import { dateBR, ENTRY_STATUS_COLOR, ENTRY_STATUS_LABEL, money, todayISO } from "@/lib/format";
import { FinanceTabs } from "../finance-nav";

export const metadata = { title: "Contas a receber e a pagar" };

export default async function EntriesPage({ searchParams }: PageProps<"/financeiro/titulos">) {
  const sp = await searchParams;
  const type = sp.tipo === "RECEBER" ? "RECEBER" : "PAGAR";
  const view = typeof sp.ver === "string" ? sp.ver : "abertos";
  const month = typeof sp.mes === "string" && /^\d{4}-\d{2}$/.test(sp.mes) ? sp.mes : "";
  const today = todayISO();
  const fe = schema.financialEntries;
  const where: SQL[] = [eq(fe.type, type)];
  if (view === "abertos") where.push(inArray(fe.status, ["ABERTO", "PARCIAL"]));
  if (view === "vencidos") where.push(inArray(fe.status, ["ABERTO", "PARCIAL"]), lt(fe.dueDate, today));
  if (view === "pagos") where.push(eq(fe.status, "PAGO"));
  if (month) where.push(gte(fe.dueDate, `${month}-01`), lt(fe.dueDate, addMonths(`${month}-01`, 1)));
  const rows = await db
    .select({ e: fe, customer: schema.customers.name, supplier: schema.suppliers.name, employee: schema.employees.name })
    .from(fe)
    .leftJoin(schema.customers, eq(schema.customers.id, fe.customerId))
    .leftJoin(schema.suppliers, eq(schema.suppliers.id, fe.supplierId))
    .leftJoin(schema.employees, eq(schema.employees.id, fe.employeeId))
    .where(and(...where))
    .orderBy(view === "pagos" ? desc(fe.paidAt) : asc(fe.dueDate))
    .limit(300);
  const total = rows.reduce((s, r) => s + Number(r.e.amount) - Number(r.e.paidAmount), 0);
  const label = type === "RECEBER" ? "A receber" : "A pagar";
  const q = (v: string) => `/financeiro/titulos?tipo=${type}&ver=${v}${month ? `&mes=${month}` : ""}`;
  return (
    <>
      <PageHeader title={label} subtitle={view !== "pagos" ? `Em aberto nesta lista: ${money(total)}` : undefined} actions={<LinkButton href={`/financeiro/novo?tipo=${type}`}>{type === "RECEBER" ? "Nova receita" : "Nova despesa"}</LinkButton>} />
      <FinanceTabs active={type === "RECEBER" ? "receber" : "pagar"} />
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
        {[["abertos", "Em aberto"], ["vencidos", "Vencidos"], ["pagos", type === "RECEBER" ? "Recebidos" : "Pagos"], ["todos", "Todos"]].map(([v, l]) => (
          <Link key={v} href={q(v)} className={`rounded-full px-3 py-1 ${view === v ? "bg-indigo-600 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}>{l}</Link>
        ))}
        <form className="ml-auto flex items-center gap-2">
          <input type="hidden" name="tipo" value={type} /><input type="hidden" name="ver" value={view} />
          <input type="month" name="mes" defaultValue={month} className="input w-44" />
          <button className="btn-secondary">Filtrar mês</button>
        </form>
      </div>
      <div className="card overflow-x-auto">
        {rows.length === 0 ? <Empty>Nada por aqui.</Empty> : (
          <table className="table">
            <thead><tr><th>Vencimento</th><th>Descrição</th><th>{type === "RECEBER" ? "Cliente" : "Fornecedor / pessoa"}</th><th>Categoria</th><th>Situação</th><th className="text-right">Valor</th><th className="text-right">Falta</th></tr></thead>
            <tbody>
              {rows.map(({ e, customer, supplier, employee }) => {
                const open = Number(e.amount) - Number(e.paidAmount);
                const late = ["ABERTO", "PARCIAL"].includes(e.status) && e.dueDate < today;
                return (
                  <tr key={e.id}>
                    <td className={late ? "font-semibold text-rose-700" : "text-slate-600"}>{dateBR(e.dueDate)}</td>
                    <td><Link href={`/financeiro/${e.id}`} className="font-medium text-indigo-700 hover:underline">{e.description}</Link></td>
                    <td className="text-slate-600">{customer ?? supplier ?? employee}</td>
                    <td className="text-slate-500">{e.category}</td>
                    <td><Badge label={late ? (e.status === "PARCIAL" ? "Parcial · vencido" : "Vencido") : ENTRY_STATUS_LABEL[e.status]} color={late ? "bg-rose-100 text-rose-800" : ENTRY_STATUS_COLOR[e.status]} /></td>
                    <td className="text-right">{money(e.amount)}</td>
                    <td className="text-right font-medium">{e.status === "CANCELADO" ? "" : money(open)}</td>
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
