import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { PageHeader } from "@/components/ui";
import { suggestedPurchase } from "@/lib/operations";
import { stockRows } from "@/lib/operations-server";
import { SuggestionForm } from "./suggestion-form";

export const metadata = { title: "Sugestão de compra" };

export default async function SuggestionPage() {
  const [mats, rows, suppliers] = await Promise.all([
    db.select().from(schema.materials).where(eq(schema.materials.active, true)).orderBy(asc(schema.materials.category), asc(schema.materials.name)),
    stockRows(),
    db.select({ id: schema.suppliers.id, name: schema.suppliers.name }).from(schema.suppliers).where(eq(schema.suppliers.active, true)).orderBy(asc(schema.suppliers.name)),
  ]);
  const list = mats
    .map((m) => ({ m, r: rows.get(m.id)!, buy: suggestedPurchase(rows.get(m.id)!) }))
    .filter((x) => x.buy > 0)
    .map(({ m, r, buy }) => ({
      id: m.id, name: m.name, category: m.category, unit: m.unit, unitCost: Number(m.unitCost), supplierId: m.supplierId,
      stock: r.stock, reserved: r.reserved, onOrder: r.onOrder, min: r.min, buy,
    }));
  return (
    <>
      <PageHeader title="Sugestão de compra" subtitle="O que falta para as ordens de produção abertas e para voltar ao estoque mínimo, já descontando o que está a caminho." />
      <SuggestionForm rows={list} suppliers={suppliers} />
    </>
  );
}
