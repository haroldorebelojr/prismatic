import Link from "next/link";
import { and, asc, eq, ilike, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import { Empty, LinkButton, PageHeader } from "@/components/ui";
import { money, number, UNIT_LABEL } from "@/lib/format";
import { listCategories } from "./queries";
import { LETTER_PART_LABEL, type LetterPart } from "@/lib/calc-config";

export const metadata = { title: "Insumos" };

export default async function MaterialsPage({ searchParams }: PageProps<"/insumos">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const cat = typeof sp.categoria === "string" ? sp.categoria : "";
  const m = schema.materials;
  const filters: SQL[] = [];
  if (q) filters.push(ilike(m.name, `%${q}%`));
  if (cat) filters.push(eq(m.category, cat));
  const [rows, categories] = await Promise.all([
    db.select().from(m).where(filters.length ? and(...filters) : undefined).orderBy(asc(m.category), asc(m.name)),
    listCategories(),
  ]);

  return (
    <>
      <PageHeader
        title="Insumos"
        subtitle="Custos usados no cálculo dos orçamentos. Os preços iniciais são estimativas: ajuste para os seus."
        actions={<LinkButton href="/insumos/novo">Novo insumo</LinkButton>}
      />
      <form className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="Buscar insumo" className="input max-w-xs" />
        <select name="categoria" defaultValue={cat} className="input max-w-xs">
          <option value="">Todas as categorias</option>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select>
        <button className="btn-secondary">Filtrar</button>
      </form>
      <div className="card overflow-x-auto">
        {rows.length === 0 ? (
          <Empty>Nenhum insumo encontrado.</Empty>
        ) : (
          <table className="table">
            <thead>
              <tr><th>Insumo</th><th>Categoria</th><th>Código</th><th className="text-right">Custo</th><th className="text-right">Estoque</th><th className="text-right">Mínimo</th><th>Letra caixa</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const low = Number(r.stockQty) < Number(r.minStockQty);
                return (
                  <tr key={r.id} className={r.active ? "" : "opacity-50"}>
                    <td><Link href={`/insumos/${r.id}`} className="font-medium text-indigo-700 hover:underline">{r.name}</Link></td>
                    <td className="text-slate-600">{r.category}</td>
                    <td className="font-mono text-xs text-slate-500">{r.sku}</td>
                    <td className="whitespace-nowrap text-right">{money(r.unitCost)} / {UNIT_LABEL[r.unit]}</td>
                    <td className={`text-right ${low ? "font-semibold text-rose-700" : ""}`}>{number(r.stockQty)} {UNIT_LABEL[r.unit]}</td>
                    <td className="text-right text-slate-500">{number(r.minStockQty)}</td>
                    <td className="text-xs text-slate-500">{r.letterParts.map((p) => LETTER_PART_LABEL[p as LetterPart] ?? p).join(", ")}</td>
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
