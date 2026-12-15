/** Execução dos agentes: chamada ao Claude, laço de ferramentas, limite de gasto e registro. */
import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { and, eq, gte, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { monthISO } from "@/lib/format";
import { AI_MODELS, DEFAULT_AI_MODEL, usageCost } from "./pricing";

type Beta = Anthropic.Beta.Messages.MessageCreateParamsNonStreaming;
export type AgentMessage = Anthropic.Beta.Messages.BetaMessageParam;
export type AgentTool = {
  def: Anthropic.Beta.Messages.BetaTool;
  run: (input: Record<string, unknown>) => Promise<unknown>;
};
type Kind = (typeof schema.agentKind.enumValues)[number];

export class AiNotConfigured extends Error {}

export function aiConfigured() {
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
}

export async function aiSettings() {
  const [s] = await db.select({ model: schema.settings.aiModel, limit: schema.settings.aiMonthlyLimitUsd }).from(schema.settings);
  const model = s?.model && AI_MODELS[s.model] ? s.model : DEFAULT_AI_MODEL;
  return { model, limit: Number(s?.limit ?? 30) };
}

export async function monthSpend() {
  const [r] = await db
    .select({ v: sql<string>`coalesce(sum(${schema.agentRuns.costUsd}), 0)` })
    .from(schema.agentRuns)
    .where(gte(schema.agentRuns.createdAt, new Date(`${monthISO()}-01T03:00:00Z`)));
  return Number(r.v);
}

export type RunResult = {
  runId: number;
  status: "OK" | "ERRO" | "RECUSADO" | "LIMITE";
  text: string;
  messages: AgentMessage[];
  result?: unknown;
  costUsd: number;
};

/**
 * Roda um agente. Ferramentas só consultam ou preparam rascunhos; nada é gravado
 * de forma definitiva sem o usuário confirmar na tela.
 */
export async function runAgent(o: {
  agent: Kind;
  system: string;
  messages: AgentMessage[];
  tools?: AgentTool[];
  effort?: "low" | "medium" | "high";
  /** JSON Schema da resposta final (saída estruturada) */
  format?: Record<string, unknown>;
  input?: string;
  userId?: number | null;
  conversationId?: number | null;
  maxSteps?: number;
}): Promise<RunResult> {
  if (!aiConfigured()) throw new AiNotConfigured();
  const { model, limit } = await aiSettings();
  const spent = await monthSpend();
  const messages = [...o.messages];
  const log = async (status: RunResult["status"], text: string, extra: Partial<typeof schema.agentRuns.$inferInsert> = {}) => {
    const [row] = await db
      .insert(schema.agentRuns)
      .values({ agent: o.agent, status: status === "LIMITE" ? "ERRO" : status, model, input: o.input ?? null, output: text, userId: o.userId ?? null, conversationId: o.conversationId ?? null, ...extra })
      .returning({ id: schema.agentRuns.id });
    return row.id;
  };
  if (limit > 0 && spent >= limit) {
    const text = `O limite de gasto com IA deste mês (US$ ${limit.toFixed(2)}) foi atingido. Aumente em Configurações → Agentes de IA.`;
    return { runId: await log("LIMITE", text), status: "LIMITE", text, messages, costUsd: 0 };
  }

  const client = new Anthropic();
  const tools = o.tools ?? [];
  const byName = new Map(tools.map((t) => [t.def.name, t]));
  const calls: { name: string; input: unknown }[] = [];
  let inTok = 0;
  let outTok = 0;
  let cost = 0;
  const maxSteps = o.maxSteps ?? 8;
  try {
    for (let step = 0; step < maxSteps; step++) {
      const params: Beta = {
        model,
        max_tokens: 16000,
        system: [{ type: "text", text: o.system, cache_control: { type: "ephemeral" } }],
        messages,
        output_config: { effort: o.effort ?? "medium", ...(o.format ? { format: { type: "json_schema", schema: o.format } } : {}) },
        ...(tools.length ? { tools: tools.map((t) => t.def) } : {}),
        ...(AI_MODELS[model]?.fallbacks ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
      };
      const res = await client.beta.messages.create(params);
      inTok += res.usage.input_tokens + (res.usage.cache_creation_input_tokens ?? 0) + (res.usage.cache_read_input_tokens ?? 0);
      outTok += res.usage.output_tokens;
      cost += usageCost(model, res.usage);
      messages.push({ role: "assistant", content: res.content });
      const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n").trim();

      if (res.stop_reason === "refusal") {
        const msg = "O Claude não quis responder a este pedido. Tente reformular.";
        return { runId: await log("RECUSADO", msg, { toolCalls: calls, inputTokens: inTok, outputTokens: outTok, costUsd: cost.toFixed(4) }), status: "RECUSADO", text: msg, messages, costUsd: cost };
      }
      if (res.stop_reason === "pause_turn") continue;
      const uses = res.content.filter((b): b is Anthropic.Beta.Messages.BetaToolUseBlock => b.type === "tool_use");
      if (res.stop_reason !== "tool_use" || !uses.length) {
        let result: unknown;
        if (o.format) {
          try {
            result = JSON.parse(text);
          } catch {
            const msg = "A resposta veio incompleta. Tente de novo.";
            return { runId: await log("ERRO", text, { toolCalls: calls, inputTokens: inTok, outputTokens: outTok, costUsd: cost.toFixed(4) }), status: "ERRO", text: msg, messages, costUsd: cost };
          }
        }
        const runId = await log("OK", text, { result: result ?? null, toolCalls: calls, inputTokens: inTok, outputTokens: outTok, costUsd: cost.toFixed(4) });
        return { runId, status: "OK", text, messages, result, costUsd: cost };
      }
      const results: Anthropic.Beta.Messages.BetaToolResultBlockParam[] = [];
      for (const u of uses) {
        calls.push({ name: u.name, input: u.input });
        const tool = byName.get(u.name);
        try {
          if (!tool) throw new Error(`Ferramenta desconhecida: ${u.name}`);
          const out = await tool.run((u.input ?? {}) as Record<string, unknown>);
          results.push({ type: "tool_result", tool_use_id: u.id, content: typeof out === "string" ? out : JSON.stringify(out) });
        } catch (e) {
          results.push({ type: "tool_result", tool_use_id: u.id, content: `Erro: ${(e as Error).message}`, is_error: true });
        }
      }
      messages.push({ role: "user", content: results });
    }
    const msg = "O agente usou o número máximo de passos sem terminar. Tente um pedido mais específico.";
    return { runId: await log("ERRO", msg, { toolCalls: calls, inputTokens: inTok, outputTokens: outTok, costUsd: cost.toFixed(4) }), status: "ERRO", text: msg, messages, costUsd: cost };
  } catch (e) {
    let msg = "Não consegui falar com o Claude agora. Tente de novo em instantes.";
    if (e instanceof Anthropic.AuthenticationError) msg = "A chave da API do Claude é inválida. Confira o ANTHROPIC_API_KEY.";
    else if (e instanceof Anthropic.RateLimitError) msg = "Muitos pedidos seguidos ao Claude. Espere um minuto e tente de novo.";
    else if (e instanceof Anthropic.BadRequestError) msg = `Pedido recusado pela API: ${e.message}`;
    else if (e instanceof Anthropic.APIError) msg = `Erro da API do Claude (${e.status}).`;
    console.error("[ia]", e);
    return { runId: await log("ERRO", msg, { toolCalls: calls, inputTokens: inTok, outputTokens: outTok, costUsd: cost.toFixed(4) }), status: "ERRO", text: msg, messages, costUsd: cost };
  }
}

/** Ferramenta com esquema estrito (o Claude sempre manda os campos no formato certo). */
export function tool(name: string, description: string, properties: Record<string, unknown>, run: AgentTool["run"], required = Object.keys(properties)): AgentTool {
  return {
    def: { name, description, strict: true, input_schema: { type: "object", properties, required, additionalProperties: false } },
    run,
  };
}

export async function latestRun(agent: Kind, since?: Date) {
  const where = since ? and(eq(schema.agentRuns.agent, agent), gte(schema.agentRuns.createdAt, since)) : eq(schema.agentRuns.agent, agent);
  const [r] = await db.select().from(schema.agentRuns).where(where).orderBy(sql`${schema.agentRuns.id} desc`).limit(1);
  return r ?? null;
}
