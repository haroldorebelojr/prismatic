/** Agentes de compras, cobrança e resumo do dia. Só leem e preparam rascunhos. */
import "server-only";
import { todayISO } from "@/lib/format";
import { buscarClientes, buscarInsumos, listarOrdens, listarTitulos, READ_TOOLS, sugestaoCompra } from "./data-tools";
import { runAgent } from "./run";

const BUSINESS = "Empresa de comunicação visual (corte a laser em acrílico, neon LED, letra caixa, placas, adesivos e instalação). Escreva em português do Brasil, valores em R$ e datas em dd/mm/aaaa.";

/* ---------------- Compras ---------------- */

export const PURCHASE_SCHEMA = {
  type: "object",
  properties: {
    resumo: { type: "string", description: "2 a 4 frases: o que é urgente e por quê" },
    prioridades: {
      type: "array",
      items: {
        type: "object",
        properties: {
          insumo_id: { type: "integer" },
          urgencia: { type: "string", enum: ["ALTA", "MEDIA", "BAIXA"] },
          motivo: { type: "string" },
        },
        required: ["insumo_id", "urgencia", "motivo"],
        additionalProperties: false,
      },
    },
    pedidos: {
      type: "array",
      items: {
        type: "object",
        properties: {
          fornecedor_id: { type: "integer" },
          itens: {
            type: "array",
            items: {
              type: "object",
              properties: { insumo_id: { type: "integer" }, quantidade: { type: "number" } },
              required: ["insumo_id", "quantidade"],
              additionalProperties: false,
            },
          },
          mensagem_fornecedor: { type: "string", description: "mensagem curta de WhatsApp pedindo cotação/confirmação, com itens e quantidades" },
        },
        required: ["fornecedor_id", "itens", "mensagem_fornecedor"],
        additionalProperties: false,
      },
    },
    sem_fornecedor: { type: "array", items: { type: "string" }, description: "insumos que precisam ser comprados mas não têm fornecedor preferido" },
  },
  required: ["resumo", "prioridades", "pedidos", "sem_fornecedor"],
  additionalProperties: false,
};

export type PurchaseAdvice = {
  resumo: string;
  prioridades: { insumo_id: number; urgencia: "ALTA" | "MEDIA" | "BAIXA"; motivo: string }[];
  pedidos: { fornecedor_id: number; itens: { insumo_id: number; quantidade: number }[]; mensagem_fornecedor: string }[];
  sem_fornecedor: string[];
};

export function purchaseAdvice(userId: number) {
  return runAgent({
    agent: "COMPRAS",
    system: `${BUSINESS} Hoje é ${todayISO()}.

Você ajuda o comprador. Chame sugestao_compra e listar_ordens_producao (ABERTAS e ATRASADAS) e decida:
- prioridades: ALTA quando falta para uma ordem aberta ou atrasada, ou quando o prazo do fornecedor faz o estoque acabar antes de chegar; MEDIA quando está abaixo do mínimo; BAIXA o resto.
- pedidos: agrupe por fornecedor preferido. Use a quantidade sugerida ("comprar"), arredondando para cima em unidades inteiras de compra quando fizer sentido (chapas, rolos, unidades).
- mensagem_fornecedor: tom cordial e direto, para WhatsApp, listando itens e quantidades e pedindo preço e prazo.
- Insumos sem fornecedor vão em sem_fornecedor.
Use só ids que as ferramentas devolveram. Responda só com o JSON pedido.`,
    messages: [{ role: "user", content: "Analise o que precisamos comprar agora." }],
    tools: [sugestaoCompra, listarOrdens, buscarInsumos],
    format: PURCHASE_SCHEMA,
    effort: "medium",
    input: "Análise de compras",
    userId,
  });
}

/* ---------------- Cobrança ---------------- */

export const COLLECTION_SCHEMA = {
  type: "object",
  properties: {
    resumo: { type: "string" },
    mensagens: {
      type: "array",
      items: {
        type: "object",
        properties: {
          cliente: { type: "string" },
          titulos_ids: { type: "array", items: { type: "integer" } },
          valor_total: { type: "number" },
          dias_atraso: { type: "integer" },
          tom: { type: "string", enum: ["LEMBRETE", "COBRANCA", "FIRME"] },
          mensagem: { type: "string" },
        },
        required: ["cliente", "titulos_ids", "valor_total", "dias_atraso", "tom", "mensagem"],
        additionalProperties: false,
      },
    },
  },
  required: ["resumo", "mensagens"],
  additionalProperties: false,
};

export type CollectionDrafts = {
  resumo: string;
  mensagens: { cliente: string; titulos_ids: number[]; valor_total: number; dias_atraso: number; tom: "LEMBRETE" | "COBRANCA" | "FIRME"; mensagem: string }[];
};

export function collectionDrafts(userId: number, companyName: string, pixKey: string | null) {
  return runAgent({
    agent: "COBRANCA",
    system: `${BUSINESS} Hoje é ${todayISO()}. A empresa se chama ${companyName}.${pixKey ? ` Chave PIX para pagamento: ${pixKey}.` : ""}

Você prepara mensagens de cobrança para WhatsApp. Chame listar_titulos com tipo RECEBER e situacao VENCIDOS. Junte os títulos do mesmo cliente numa mensagem só.
Tom pelo maior atraso: até 7 dias = LEMBRETE (gentil, "talvez tenha passado despercebido"); 8 a 30 = COBRANCA (educada e clara, pede data de pagamento); acima de 30 = FIRME (respeitosa, cita o valor e pede retorno hoje).
Cada mensagem: cumprimento pelo primeiro nome se souber, o que é (número do orçamento ou descrição), valor em aberto, vencimento, ${pixKey ? "a chave PIX, " : ""}e assinatura com o nome da empresa. Curta, sem ameaças, sem juros que não foram combinados.
Use só os títulos que a ferramenta devolveu. Responda só com o JSON pedido.`,
    messages: [{ role: "user", content: "Prepare as mensagens de cobrança dos títulos vencidos." }],
    tools: [listarTitulos, buscarClientes],
    format: COLLECTION_SCHEMA,
    effort: "medium",
    input: "Mensagens de cobrança",
    userId,
  });
}

/* ---------------- Resumo do dia ---------------- */

export function dailySummary(userId: number) {
  const today = todayISO();
  return runAgent({
    agent: "RESUMO",
    system: `${BUSINESS} Hoje é ${today}.

Escreva o resumo do dia para o dono, em markdown curto (no máximo ~15 linhas):
**Hoje** (entregas, instalações e visitas do dia; ordens que vencem hoje), **Atenção** (ordens atrasadas, insumos faltando para produção, contas vencidas a receber e a pagar), **Dinheiro** (saldo e o que entra e sai nos próximos 7 dias) e, se houver, **Orçamentos para acompanhar** (enviados há mais de 3 dias sem resposta).
Use as ferramentas para conferir os números; não invente. Ponha links internos em markdown para o que precisa de ação, ex. [OP 5003](/producao/3). Se uma seção não tiver nada, omita.`,
    messages: [{ role: "user", content: "Faça o resumo de hoje." }],
    tools: READ_TOOLS,
    effort: "low",
    input: `Resumo do dia ${today}`,
    userId,
  });
}
