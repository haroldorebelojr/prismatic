import Link from "next/link";
import { Markdown } from "@/components/markdown";
import { RunAgentButton } from "@/components/run-agent-button";
import { aiConfigured, latestRun } from "@/lib/ai/run";
import { dateTimeBR, todayISO } from "@/lib/format";
import { runDailySummary } from "@/app/(app)/summary-actions";

/** Resumo do dia feito pela IA, no topo do Painel. Gerado sob demanda (uma chamada por clique). */
export async function DailySummary() {
  if (!aiConfigured()) {
    return (
      <div className="card mb-6 p-4 text-sm text-slate-600">
        ✨ Resumo do dia com IA: ligue em <Link href="/configuracoes/ia" className="text-indigo-700 hover:underline">Configurações → Agentes de IA</Link>.
      </div>
    );
  }
  const since = new Date(`${todayISO()}T03:00:00Z`); // meia-noite em Brasília
  const run = await latestRun("RESUMO", since);
  return (
    <div className="card mb-6 p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">✨ Resumo do dia</h2>
        <div className="flex items-center gap-3">
          {run && <span className="text-xs text-slate-400">feito às {dateTimeBR(run.createdAt).split(" ").pop()}</span>}
          <RunAgentButton action={runDailySummary} label={run ? "Atualizar" : "Gerar resumo de hoje"} enabled />
        </div>
      </div>
      {run ? (
        run.status === "OK" ? <div className="text-sm"><Markdown text={run.output ?? ""} /></div> : <p className="text-sm text-red-700">{run.output}</p>
      ) : (
        <p className="text-sm text-slate-500">Entregas e instalações de hoje, atrasos, faltas de insumo e contas vencidas, num parágrafo só.</p>
      )}
    </div>
  );
}
