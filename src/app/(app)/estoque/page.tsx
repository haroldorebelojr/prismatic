import Link from "next/link";
import { and, asc, eq, ilike, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import { Badge, Empty, LinkButton, PageHeader } from "@/components/ui";
import { money, number, STOCK_STATUS_COLOR, STOCK_STATUS_LABEL, UNIT_LABEL } from "@/lib/format";
import { STOCK_STATUS, suggestedPurchase } from "@/lib/operations";
import { stockRows } from "@/lib/operations-server";
import { listCategories } from "../insumos/queries";

export const metadata = { title: "Estoque" };

export default async function StockPage({ searchParams }: PageProps<"/estoque">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const cat = typeof sp.categoria === "string" ? sp.categoria : "";
  const show = typeof sp.ver === "string" ? sp.ver : "";
  const m = schema.materials;
  const filters: SQL[] = [eq(m.active, true)];
  if (q) filters.push(ilike(m.name, `%${q}%`));
  if (cat) filters.push(eq(m.category, cat));
  const [mats, rows, categories] = await Promise.all([
    db.select().from(m).where(and(...filters)).orderBy(asc(m.category), asc(m.name)),
    stockRows(),
    listCategories(),
  ]);
  const list = mats
    .map((mat) => {
      const r = rows.get(mat.id)!;
      return { mat, r, st: STOCK_STATUS(r), buy: suggestedPurchase(r) };
    })
    .filter((x) => (show === "alerta" ? x.st !== "OK" : true));
  const value = mats.reduce((s, mat) => s + Math.max(0, Number(mat.stockQty)) * Number(mat.unitCost), 0);
  const alerts = mats.filter((mat) => STOCK_STATUS(rows.get(mat.id)!) !== "OK").length;

  return (
    <>
      <PageHeader
        title="Estoque"
        subtitle={`Valor em estoque ${money(value)} · ${alerts} insumo(s) pedindo atenção`}
        actions={<LinkButton href="/compras/sugestao">Sugestão de compra</LinkButton>}
      />
      <form className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="Buscar insumo" className="input max-w-xs" />
        <select name="categoria" defaultValue={cat} className="input max-w-xs">
          <option value="">Todas as categorias</option>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select name="ver" defaultValue={show} className="input max-w-xs">
          <option value="">Todos</option>
          <option value="alerta">Só abaixo do mínimo ou em falta</option>
        </select>
        <button className="btn-secondary">Filtrar</button>
      </form>
      <div className="card overflow-x-auto">
        {list.length === 0 ? (
          <Empty>Nenhum insumo encontrado.</Empty>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Insumo</th><th className="text-right">Em estoque</th><th className="text-right">Reservado</th><th className="text-right">Disponível</th>
                <th className="text-right">A caminho</th><th className="text-right">Mínimo</th><th>Situação</th><th className="text-right">Comprar</th>
              </tr>
            </thead>
            <tbody>
              {list.map(({ mat, r, st, buy }) => {
                const u = UNIT_LABEL[mat.unit];
                return (
                  <tr key={mat.id}>
                    <td><Link href={`/estoque/${mat.id}`} className="font-medium text-indigo-700 hover:underline">{mat.name}</Link><div className="text-xs text-slate-500">{mat.category}</div></td>
                    <td className="whitespace-nowrap text-right">{number(r.stock)} {u}</td>
                    <td className="text-right text-slate-500">{r.reserved ? number(r.reserved) : ""}</td>
                    <td className={`text-right font-medium ${r.stock - r.reserved < 0 ? "text-rose-700" : ""}`}>{number(r.stock - r.reserved)}</td>
                    <td className="text-right text-slate-500">{r.onOrder ? number(r.onOrder) : ""}</td>
                    <td className="text-right text-slate-500">{number(r.min)}</td>
                    <td><Badge label={STOCK_STATUS_LABEL[st]} color={STOCK_STATUS_COLOR[st]} /></td>
                    <td className="whitespace-nowrap text-right font-medium text-indigo-800">{buy > 0 ? `${number(buy)} ${u}` : ""}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
      <p className="mt-3 text-xs text-slate-500">Reservado = insumos das ordens de produção que ainda não deram baixa. A caminho = pedidos de compra enviados e ainda não recebidos.</p>
    </>
  );
}
