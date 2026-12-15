import { desc } from "drizzle-orm";
import { db, schema } from "@/db";
import { SettingsTabs } from "@/components/config-fields";
import { Badge, PageHeader } from "@/components/ui";
import { AGENT_LABEL, AI_MODELS } from "@/lib/ai/pricing";
import { aiConfigured, aiSettings, monthSpend } from "@/lib/ai/run";
import { dateBR } from "@/lib/format";
import { saveAiSettings } from "./actions";

export const metadata = { title: "Agentes de IA" };
const usd = (v: number) => `US$ ${v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;

export default async function AiSettingsPage() {
  const [cfg, spent, runs] = await Promise.all([
    aiSettings(),
    monthSpend(),
    db.select().from(schema.agentRuns).orderBy(desc(schema.agentRuns.id)).limit(30),
  ]);
  const on = aiConfigured();
  return (
    <>
      <PageHeader title="Configurações" subtitle="Agentes de IA: assistente, orçamento, compras, cobrança e resumo do dia." />
      <SettingsTabs active="ia" />
      <div className={`card mb-6 p-5 text-sm ${on ? "border-emerald-200 bg-emerald-50" : "border-amber-200 bg-amber-50"}`}>
        {on ? (
          <p className="text-emerald-900"><b>IA ligada.</b> A chave da Anthropic foi encontrada no servidor.</p>
        ) : (
          <div className="space-y-2 text-amber-950">
            <p><b>IA desligada.</b> Para ligar:</p>
            <ol className="ml-5 list-decimal space-y-1">
              <li>Crie uma conta em <a href="https://console.anthropic.com" target="_blank" rel="noreferrer" className="text-indigo-700 underline">console.anthropic.com</a>, adicione créditos e gere uma chave em “API keys”.</li>
              <li>No arquivo <code>.env</code> da pasta do sistema, acrescente a linha <code>ANTHROPIC_API_KEY=sk-ant-...</code> com a sua chave.</li>
              <li>Reinicie o sistema (<code>docker compose up -d</code> ou pare e rode <code>npm run dev</code> de novo).</li>
            </ol>
            <p>A chave fica só no seu servidor; ela não é gravada no banco nem aparece nas telas.</p>
          </div>
        )}
      </div>
      <form action={saveAiSettings} className="card mb-6 grid gap-4 p-6 md:grid-cols-6">
        <label className="md:col-span-3"><span className="label">Modelo</span>
          <select name="aiModel" defaultValue={cfg.model} className="input">{Object.entries(AI_MODELS).map(([k, m]) => <option key={k} value={k}>{m.label} · US$ {m.input}/{m.output} por milhão de tokens</option>)}</select>
        </label>
        <label className="md:col-span-2"><span className="label">Limite de gasto por mês (US$)</span><input name="aiMonthlyLimitUsd" inputMode="decimal" defaultValue={String(cfg.limit).replace(".", ",")} className="input" /></label>
        <div className="self-end pb-2 text-sm md:col-span-1">Gasto no mês: <b>{usd(spent)}</b></div>
        <p className="text-xs text-slate-500 md:col-span-6">Ao atingir o limite, os agentes param até o mês seguinte (ou até você aumentar). 0 = sem limite.</p>
        <div className="md:col-span-6"><button className="btn-primary">Salvar</button></div>
      </form>
      <div className="card overflow-x-auto">
        <h2 className="p-4 font-semibold">Últimas execuções</h2>
        <table className="table">
          <thead><tr><th>Quando</th><th>Agente</th><th>Pedido</th><th>Consultas</th><th className="text-right">Custo</th><th></th></tr></thead>
          <tbody>
            {runs.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap">{dateBR(r.createdAt)} {r.createdAt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" })}</td>
                <td>{AGENT_LABEL[r.agent]}</td>
                <td className="max-w-md truncate text-xs text-slate-600">{r.input}</td>
                <td className="text-xs text-slate-500">{r.toolCalls.map((t) => t.name).join(", ")}</td>
                <td className="text-right">{usd(Number(r.costUsd))}</td>
                <td className="text-right">{r.status !== "OK" && <Badge label={r.status === "RECUSADO" ? "recusado" : "erro"} color="bg-rose-100 text-rose-800" />}</td>
              </tr>
            ))}
            {runs.length === 0 && <tr><td colSpan={6} className="text-slate-500">Nenhuma execução ainda.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
