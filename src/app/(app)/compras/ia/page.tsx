import Link from "next/link";
import { inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { Badge, PageHeader } from "@/components/ui";
import { RunAgentButton } from "@/components/run-agent-button";
import type { PurchaseAdvice } from "@/lib/ai/ops-agents";
import { aiConfigured, latestRun } from "@/lib/ai/run";
import { dateTimeBR, money, number, UNIT_LABEL } from "@/lib/format";
import { whatsappUrl } from "@/lib/logistics";
import { createSuggestedOrder, runPurchaseAgent } from "./actions";

export const metadata = { title: "Agente de compras" };

const URG = {
  ALTA: { label: "Urgente", color: "bg-red-100 text-red-800" },
  MEDIA: { label: "Média", color: "bg-amber-100 text-amber-800" },
  BAIXA: { label: "Baixa", color: "bg-slate-100 text-slate-700" },
} as const;

export default async function PurchaseAgentPage({ searchParams }: PageProps<"/compras/ia">) {
  const { erro } = await searchParams;
  const run = await latestRun("COMPRAS");
  const advice = run?.status === "OK" ? (run.result as (PurchaseAdvice & { criados?: Record<string, number> }) | null) : null;
  const matIds = advice ? [...new Set([...advice.prioridades.map((p) => p.insumo_id), ...advice.pedidos.flatMap((p) => p.itens.map((i) => i.insumo_id))])] : [];
  const supIds = advice ? advice.pedidos.map((p) => p.fornecedor_id) : [];
  const [mats, sups] = await Promise.all([
    matIds.length ? db.select().from(schema.materials).where(inArray(schema.materials.id, matIds)) : [],
    supIds.length ? db.select().from(schema.suppliers).where(inArray(schema.suppliers.id, supIds)) : [],
  ]);
  const mat = new Map(mats.map((m) => [m.id, m]));
  const sup = new Map(sups.map((s) => [s.id, s]));
  const enabled = aiConfigured();
  return (
    <>
      <PageHeader
        title="Agente de compras"
        subtitle="Olha estoque, mínimos, o que as ordens de produção precisam e o prazo de cada fornecedor. Sugere prioridades, pedidos e a mensagem para o fornecedor. Nada é criado sem você clicar."
        actions={<Link href="/compras" className="btn-secondary">← Compras</Link>}
      />
      {!enabled && <div className="card mb-6 border-amber-200 bg-amber-50 p-4 text-sm">A IA ainda não está ligada. Veja em <Link href="/configuracoes/ia" className="text-indigo-700 hover:underline">Configurações → Agentes de IA</Link>.</div>}
      {erro && <p className="mb-4 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">O pedido sugerido não tinha fornecedor ou insumos válidos. Rode a análise de novo.</p>}
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <RunAgentButton action={runPurchaseAgent} label={advice ? "Analisar de novo" : "Analisar compras agora"} enabled={enabled} />
        {run && <span className="text-sm text-slate-500">Última análise: {dateTimeBR(run.createdAt)}{run.status !== "OK" ? ` (${run.output})` : ""}</span>}
      </div>
      {advice && (
        <>
          <div className="card mb-6 p-4 text-sm">{advice.resumo}</div>
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="card">
              <h2 className="p-4 font-semibold">Prioridades</h2>
              <ul className="divide-y divide-slate-100 text-sm">
                {advice.prioridades.map((p) => (
                  <li key={p.insumo_id} className="flex items-start gap-3 px-4 py-2">
                    <Badge label={URG[p.urgencia].label} color={URG[p.urgencia].color} />
                    <div className="flex-1">
                      <Link href={`/insumos/${p.insumo_id}`} className="font-medium hover:underline">{mat.get(p.insumo_id)?.name ?? `Insumo ${p.insumo_id}`}</Link>
                      <div className="text-slate-600">{p.motivo}</div>
                    </div>
                  </li>
                ))}
                {advice.prioridades.length === 0 && <li className="px-4 py-3 text-slate-500">Nada urgente para comprar.</li>}
              </ul>
              {advice.sem_fornecedor.length > 0 && <p className="border-t border-slate-100 px-4 py-3 text-sm text-amber-800">Sem fornecedor preferido: {advice.sem_fornecedor.join(", ")}.</p>}
            </div>
            <div className="space-y-4">
              {advice.pedidos.map((p, idx) => {
                const s = sup.get(p.fornecedor_id);
                const total = p.itens.reduce((t, i) => t + i.quantidade * Number(mat.get(i.insumo_id)?.unitCost ?? 0), 0);
                const created = advice.criados?.[idx];
                return (
                  <div key={idx} className="card p-4 text-sm">
                    <div className="mb-2 flex items-center justify-between">
                      <h3 className="font-semibold">{s?.name ?? `Fornecedor ${p.fornecedor_id}`}</h3>
                      <span className="text-slate-500">≈ {money(total)}</span>
                    </div>
                    <ul className="mb-3 list-disc pl-5 text-slate-700">
                      {p.itens.map((i) => {
                        const m = mat.get(i.insumo_id);
                        return <li key={i.insumo_id}>{number(i.quantidade)} {m ? UNIT_LABEL[m.unit] : ""} · {m?.name ?? i.insumo_id}</li>;
                      })}
                    </ul>
                    <pre className="mb-3 whitespace-pre-wrap rounded-md bg-slate-50 p-3 font-sans text-slate-700">{p.mensagem_fornecedor}</pre>
                    <div className="flex flex-wrap gap-2">
                      {created ? (
                        <Link href={`/compras/${created}`} className="btn-secondary">Ver pedido criado</Link>
                      ) : (
                        <form action={createSuggestedOrder}>
                          <input type="hidden" name="runId" value={run!.id} />
                          <input type="hidden" name="idx" value={idx} />
                          <button className="btn-primary">Criar pedido (rascunho)</button>
                        </form>
                      )}
                      {s?.phone && <a href={whatsappUrl(s.phone, p.mensagem_fornecedor) ?? "#"} target="_blank" rel="noreferrer" className="btn-secondary">Abrir no WhatsApp</a>}
                    </div>
                  </div>
                );
              })}
              {advice.pedidos.length === 0 && <div className="card p-4 text-sm text-slate-500">Nenhum pedido sugerido.</div>}
            </div>
          </div>
        </>
      )}
    </>
  );
}
