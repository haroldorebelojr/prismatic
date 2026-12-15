/** Modelos oferecidos e preço por milhão de tokens (US$), para mostrar o gasto de cada agente. */
export const AI_MODELS: Record<string, { label: string; input: number; output: number; fallbacks: boolean }> = {
  "claude-opus-5-5": { label: "Claude Opus 5.5 (melhor qualidade)", input: 4, output: 20, fallbacks: true },
  "claude-sonnet-5-5": { label: "Claude Sonnet 5.5 (equilíbrio)", input: 2, output: 10, fallbacks: true },
  "claude-haiku-5-5": { label: "Claude Haiku 5.5 (mais barato)", input: 0.1, output: 0.5, fallbacks: false },
};
export const DEFAULT_AI_MODEL = "claude-opus-5-5";

export type Usage = { input_tokens: number; output_tokens: number; cache_creation_input_tokens?: number | null; cache_read_input_tokens?: number | null };

/** Custo aproximado: escrita no cache custa 1,25×, leitura do cache 0,1× da entrada. */
export function usageCost(model: string, u: Usage) {
  const p = AI_MODELS[model] ?? AI_MODELS[DEFAULT_AI_MODEL];
  const input = u.input_tokens + (u.cache_creation_input_tokens ?? 0) * 1.25 + (u.cache_read_input_tokens ?? 0) * 0.1;
  return (input * p.input + u.output_tokens * p.output) / 1_000_000;
}

export const AGENT_LABEL: Record<string, string> = {
  ASSISTENTE: "Assistente",
  ORCAMENTO: "Orçamento",
  COMPRAS: "Compras",
  COBRANCA: "Cobrança",
  RESUMO: "Resumo do dia",
};
