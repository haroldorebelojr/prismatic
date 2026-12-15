import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { PageHeader } from "@/components/ui";
import { aiConfigured } from "@/lib/ai/run";
import { dateTimeBR } from "@/lib/format";
import { DraftForm } from "./draft-form";

export const metadata = { title: "Orçamento com IA" };

export default async function QuoteAiPage() {
  const ar = schema.agentRuns;
  const runs = await db.select().from(ar).where(and(eq(ar.agent, "ORCAMENTO"))).orderBy(desc(ar.createdAt)).limit(10);
  const enabled = aiConfigured();
  return (
    <>
      <PageHeader
        title="Orçamento com IA"
        subtitle="O agente lê o pedido do cliente, escolhe as calculadoras (letra caixa, instalação, neon, locação...) e monta um RASCUNHO. Você revisa e ajusta antes de enviar."
        actions={<Link href="/orcamentos" className="btn-secondary">← Orçamentos</Link>}
      />
      {!enabled && (
        <div className="card mb-6 border-amber-200 bg-amber-50 p-4 text-sm">A IA ainda não está ligada. Veja como ligar em <Link href="/configuracoes/ia" className="text-indigo-700 hover:underline">Configurações → Agentes de IA</Link>.</div>
      )}
      <DraftForm enabled={enabled} />
      <div className="card mt-6">
        <h2 className="p-4 font-semibold">Últimos rascunhos da IA</h2>
        <ul className="divide-y divide-slate-100 text-sm">
          {runs.map((r) => {
            const qid = (r.result as { orcamento_id?: number } | null)?.orcamento_id;
            return (
              <li key={r.id} className="flex items-center gap-3 px-4 py-2">
                <span className="w-32 shrink-0 text-slate-500">{dateTimeBR(r.createdAt)}</span>
                <span className="flex-1 truncate text-slate-700">{r.input}</span>
                {qid ? <Link href={`/orcamentos/${qid}`} className="text-indigo-700 hover:underline">Orçamento</Link> : <span className="text-red-700">{r.status === "OK" ? "sem orçamento" : r.output?.slice(0, 80)}</span>}
                <span className="w-16 text-right text-slate-400">US$ {Number(r.costUsd ?? 0).toFixed(3)}</span>
              </li>
            );
          })}
          {runs.length === 0 && <li className="px-4 py-3 text-slate-500">Nenhum rascunho ainda.</li>}
        </ul>
      </div>
    </>
  );
}
