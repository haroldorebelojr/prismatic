import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { PageHeader } from "@/components/ui";
import { todayISO } from "@/lib/format";
import { EntryForm } from "./entry-form";

export const metadata = { title: "Novo lançamento" };

export default async function NewEntryPage({ searchParams }: PageProps<"/financeiro/novo">) {
  const sp = await searchParams;
  const type = sp.tipo === "RECEBER" ? "RECEBER" : "PAGAR";
  const [customers, suppliers, employees, accounts] = await Promise.all([
    db.select({ id: schema.customers.id, name: schema.customers.name }).from(schema.customers).orderBy(asc(schema.customers.name)),
    db.select({ id: schema.suppliers.id, name: schema.suppliers.name }).from(schema.suppliers).where(eq(schema.suppliers.active, true)).orderBy(asc(schema.suppliers.name)),
    db.select({ id: schema.employees.id, name: schema.employees.name }).from(schema.employees).where(eq(schema.employees.active, true)).orderBy(asc(schema.employees.name)),
    db.select({ id: schema.financialAccounts.id, name: schema.financialAccounts.name }).from(schema.financialAccounts).where(eq(schema.financialAccounts.active, true)).orderBy(schema.financialAccounts.id),
  ]);
  return (
    <>
      <PageHeader title={type === "RECEBER" ? "Nova conta a receber" : "Nova conta a pagar"} subtitle="Vendas aprovadas e compras enviadas já entram sozinhas. Use aqui para o resto: aluguel, energia, serviço avulso." />
      <EntryForm type={type} today={todayISO()} customers={customers} suppliers={suppliers} employees={employees} accounts={accounts} />
    </>
  );
}
