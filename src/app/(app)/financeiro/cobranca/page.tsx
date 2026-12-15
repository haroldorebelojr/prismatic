import Link from "next/link";
import { eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { Badge, PageHeader } from "@/components/ui";
import { RunAgentButton } from "@/components/run-agent-button";
import type { CollectionDrafts } from "@/lib/ai/ops-agents";
import { aiConfigured, latestRun } from "@/lib/ai/run";
import { dateBR, dateTimeBR, money, todayISO } from "@/lib/format";
import { whatsappUrl } from "@/lib/logistics";
import { markCharged, runCollectionAgent } from "./actions";

export const metadata = { title: "Cobrança" };

const TOM = {
  LEMBRETE: { label: "Lembrete", color: "bg-sky-100 text-sky-800" },
  COBRANCA: { label: "Cobrança", color: "bg-amber-100 text-amber-800" },
  FIRME: { label: "Firme", color: "bg-red-100 text-red-800" },
} as const;

export default async function CollectionPage() {
  const run = await latestRun("COBRANCA");
  const drafts = run?.status === "OK" ? (run.result as CollectionDrafts | null) : null;
  const ids = drafts ? drafts.mensagens.flatMap((m) => m.titulos_ids) : [];
  const fe = schema.financialEntries;
  const entries = ids.length
    ? await db.select({ id: fe.id, status: fe.status, notes: fe.notes, dueDate: fe.dueDate, phone: schema.customers.phone }).from(fe).leftJoin(schema.customers, eq(schema.customers.id, fe.customerId)).where(inArray(fe.id, ids))
    : [];
  const byId = new Map(entries.map((e) => [e.id, e]));
  const enabled = aiConfigured();
  const today = dateBR(todayISO());
  return (
    <>
      <PageHeader
        title="Cobrança com IA"
        subtitle="O agente junta os títulos vencidos de cada cliente e escreve a mensagem de WhatsApp no tom certo para o atraso. Você revisa e envia; nada sai sozinho."
        actions={<Link href="/financeiro" className="btn-secondary">← Financeiro</Link>}
      />
      {!enabled && <div className="card mb-6 border-amber-200 bg-amber-50 p-4 text-sm">A IA ainda não está ligada. Veja em <Link href="/configuracoes/ia" className="text-indigo-700 hover:underline">Configurações → Agentes de IA</Link>.</div>}
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <RunAgentButton action={runCollectionAgent} label={drafts ? "Preparar de novo" : "Preparar mensagens"} enabled={enabled} />
        {run && <span className="text-sm text-slate-500">Última vez: {dateTimeBR(run.createdAt)}{run.status !== "OK" ? ` (${run.output})` : ""}</span>}
      </div>
      {drafts && (
        <>
          <div className="card mb-6 p-4 text-sm">{drafts.resumo}</div>
          <div className="grid gap-4 lg:grid-cols-2">
            {drafts.mensagens.map((m, i) => {
              const es = m.titulos_ids.map((id) => byId.get(id)).filter((e) => e != null);
              const open = es.filter((e) => ["ABERTO", "PARCIAL"].includes(e.status));
              const phone = es.find((e) => e.phone)?.phone ?? null;
              const charged = es.some((e) => e.notes?.includes(`Cobrado por WhatsApp em ${today}`));
              const wa = whatsappUrl(phone, m.mensagem);
              return (
                <div key={i} className={`card p-4 text-sm ${open.length ? "" : "opacity-50"}`}>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <h3 className="font-semibold">{m.cliente}</h3>
                    <Badge label={TOM[m.tom].label} color={TOM[m.tom].color} />
                  </div>
                  <div className="mb-2 text-slate-500">
                    {money(m.valor_total)} · {m.dias_atraso} dia(s) de atraso ·{" "}
                    {m.titulos_ids.map((id, k) => <span key={id}>{k ? ", " : ""}<Link href={`/financeiro/${id}`} className="text-indigo-700 hover:underline">título {id}</Link></span>)}
                  </div>
                  <pre className="mb-3 whitespace-pre-wrap rounded-md bg-slate-50 p-3 font-sans text-slate-700">{m.mensagem}</pre>
                  {!open.length ? (
                    <p className="text-emerald-700">Já foi pago.</p>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      {wa ? <a href={wa} target="_blank" rel="noreferrer" className="btn-primary">Abrir no WhatsApp</a> : <span className="text-amber-700">Cliente sem telefone no cadastro.</span>}
                      {charged ? (
                        <span className="text-emerald-700">Cobrado hoje ✓</span>
                      ) : (
                        <form action={markCharged}><input type="hidden" name="ids" value={m.titulos_ids.join(",")} /><button className="btn-secondary">Marcar como cobrado</button></form>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            {drafts.mensagens.length === 0 && <div className="card p-4 text-sm text-slate-500">Nenhum título vencido. 🎉</div>}
          </div>
        </>
      )}
    </>
  );
}
