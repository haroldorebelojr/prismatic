/** Agente de orçamento: lê o pedido do cliente e monta um rascunho com as calculadoras do sistema. */
import "server-only";
import type Anthropic from "@anthropic-ai/sdk";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getCalcConfigs } from "@/lib/calc-config-server";
import { LETTER_PART_LABEL } from "@/lib/calc-config";
import { todayISO } from "@/lib/format";
import { defaultCutServiceInput, defaultInstallInput, defaultLetterInput, defaultOutsourcedInput, defaultRentalInput } from "@/lib/item-calc";
import { itemFromProduct, type ProductRow } from "@/lib/quote-build";
import { persistQuote, type QuotePayload } from "@/lib/quote-save";
import { toPricingSettings } from "@/lib/settings";
import { buscarClientes, buscarInsumos } from "./data-tools";
import { runAgent, tool } from "./run";

type AgentContent = Anthropic.Beta.Messages.BetaContentBlockParam;

const num = { type: "number" };
const nnum = { type: ["number", "null"] };
const nint = { type: ["integer", "null"] };
const nstr = { type: ["string", "null"] };

const LETTER = {
  type: ["object", "null"],
  properties: {
    texto: { type: "string", description: "o texto das letras, ex. CAFÉ AURORA" },
    altura_cm: num,
    fonte_indice: { type: "integer" },
    profundidade_cm: num,
    iluminacao: { type: "string", enum: ["FRONTAL", "BACKLIGHT", "FRONTAL_LATERAL", "SEM_LUZ"] },
    fabricacao: { type: "string", enum: ["LASER", "IMPRESSAO_3D"] },
    pintar_lateral: { type: "boolean" },
    frente_insumo_id: nint,
    fundo_insumo_id: nint,
    lateral_insumo_id: nint,
  },
  required: ["texto", "altura_cm", "fonte_indice", "profundidade_cm", "iluminacao", "fabricacao", "pintar_lateral", "frente_insumo_id", "fundo_insumo_id", "lateral_insumo_id"],
  additionalProperties: false,
};
const INSTALL = {
  type: ["object", "null"],
  properties: {
    distancia_km: num,
    altura_m: num,
    posicao_indice: { type: "integer" },
    superficie_indice: { type: "integer" },
    pecas: num,
    area_m2: num,
    risco: { type: "string", enum: ["BAIXO", "MEDIO", "ALTO", "CRITICO"] },
    horario: { type: "string", enum: ["COMERCIAL", "NOTURNO", "DOMINGO"] },
    equipe: { type: "integer" },
    equipamento_indice: { type: "integer" },
    dias_equipamento: num,
    eletrica_m: num,
  },
  required: ["distancia_km", "altura_m", "posicao_indice", "superficie_indice", "pecas", "area_m2", "risco", "horario", "equipe", "equipamento_indice", "dias_equipamento", "eletrica_m"],
  additionalProperties: false,
};

const SERVICE = {
  type: ["object", "null"],
  description: "Para LOCACAO, TERCEIRIZADO e CORTE_TERCEIROS",
  properties: {
    nome: { type: "string", description: "equipamento alugado ou serviço terceirizado" },
    dias: nnum,
    metros_corte: nnum,
  },
  required: ["nome", "dias", "metros_corte"],
  additionalProperties: false,
};

export const QUOTE_DRAFT_SCHEMA = {
  type: "object",
  properties: {
    cliente: {
      type: "object",
      properties: { id: nint, nome: { type: "string" }, telefone: nstr, email: nstr, cidade: nstr },
      required: ["id", "nome", "telefone", "email", "cidade"],
      additionalProperties: false,
    },
    titulo: { type: "string" },
    prazo_dias: nint,
    parceiro_id: nint,
    itens: {
      type: "array",
      items: {
        type: "object",
        properties: {
          tipo: { type: "string", enum: ["PRODUTO", "LETRA_CAIXA", "INSTALACAO", "LOCACAO", "TERCEIRIZADO", "CORTE_TERCEIROS"] },
          descricao: { type: "string" },
          quantidade: num,
          produto_id: nint,
          largura_cm: nnum,
          altura_cm: nnum,
          metros_lineares: nnum,
          letra: LETTER,
          instalacao: INSTALL,
          servico: SERVICE,
        },
        required: ["tipo", "descricao", "quantidade", "produto_id", "largura_cm", "altura_cm", "metros_lineares", "letra", "instalacao", "servico"],
        additionalProperties: false,
      },
    },
    perguntas_ao_cliente: { type: "array", items: { type: "string" } },
    premissas: { type: "array", items: { type: "string" } },
  },
  required: ["cliente", "titulo", "prazo_dias", "parceiro_id", "itens", "perguntas_ao_cliente", "premissas"],
  additionalProperties: false,
};

export type QuoteDraft = {
  cliente: { id: number | null; nome: string; telefone: string | null; email: string | null; cidade: string | null };
  titulo: string;
  prazo_dias: number | null;
  parceiro_id: number | null;
  itens: {
    tipo: "PRODUTO" | "LETRA_CAIXA" | "INSTALACAO" | "LOCACAO" | "TERCEIRIZADO" | "CORTE_TERCEIROS";
    descricao: string;
    quantidade: number;
    produto_id: number | null;
    largura_cm: number | null;
    altura_cm: number | null;
    metros_lineares: number | null;
    letra: { texto: string; altura_cm: number; fonte_indice: number; profundidade_cm: number; iluminacao: "FRONTAL" | "BACKLIGHT" | "FRONTAL_LATERAL" | "SEM_LUZ"; fabricacao: "LASER" | "IMPRESSAO_3D"; pintar_lateral: boolean; frente_insumo_id: number | null; fundo_insumo_id: number | null; lateral_insumo_id: number | null } | null;
    instalacao: { distancia_km: number; altura_m: number; posicao_indice: number; superficie_indice: number; pecas: number; area_m2: number; risco: "BAIXO" | "MEDIO" | "ALTO" | "CRITICO"; horario: "COMERCIAL" | "NOTURNO" | "DOMINGO"; equipe: number; equipamento_indice: number; dias_equipamento: number; eletrica_m: number } | null;
    servico: { nome: string; dias: number | null; metros_corte: number | null } | null;
  }[];
  perguntas_ao_cliente: string[];
  premissas: string[];
};

const listarModelos = tool(
  "listar_modelos_produto",
  "Modelos de produto cadastrados (placa de acrílico, neon, adesivo...). Use produto_id de um destes para itens do tipo PRODUTO.",
  {},
  async () => (await db.select().from(schema.products).where(eq(schema.products.active, true)).orderBy(asc(schema.products.name))).map((p) => ({ produto_id: p.id, nome: p.name, tipo: p.type, descricao: p.description, mede_por: Number(p.machineMinutesPerM) || Number(p.laborMinutesPerM) ? "metros lineares e/ou área" : "área (largura × altura)" })),
);

const listarParceiros = tool(
  "listar_parceiros",
  "Parceiros que indicam clientes (cerimonialistas, arquitetos...). Use quando o pedido disser que veio por indicação de alguém.",
  {},
  async () => (await db.select().from(schema.partners).where(eq(schema.partners.active, true)).orderBy(asc(schema.partners.name))).map((p) => ({ parceiro_id: p.id, nome: p.name, tipo: p.kind, comissao_percentual: Number(p.commissionPercent) })),
);

const opcoesCalculadoras = tool(
  "opcoes_calculadoras",
  "Opções das calculadoras de letra caixa e de instalação, com os índices a usar: fontes, posições, superfícies, equipamentos de altura, e os insumos marcados para cada parte da letra.",
  {},
  async () => {
    const { letter, install } = await getCalcConfigs();
    const mats = await db.select({ id: schema.materials.id, name: schema.materials.name, unit: schema.materials.unit, parts: schema.materials.letterParts }).from(schema.materials).where(eq(schema.materials.active, true));
    const byPart = Object.fromEntries(
      (["FRENTE", "FUNDO", "LATERAL"] as const).map((p) => [LETTER_PART_LABEL[p].toLowerCase(), mats.filter((m) => (m.parts ?? []).includes(p)).map((m) => ({ id: m.id, nome: m.name, unidade: m.unit }))]),
    );
    return {
      letra: {
        fontes: letter.fonts.map((f, i) => ({ indice: i, nome: f.name })),
        iluminacao: ["FRONTAL", "BACKLIGHT (luz por trás, efeito halo)", "FRONTAL_LATERAL", "SEM_LUZ"],
        fabricacao: ["LASER (lateral em fita de alumínio/ACM)", "IMPRESSAO_3D (lateral em PETG)"],
        padrao_insumos: { frente: letter.materials.front, fundo: letter.materials.back, lateral: letter.materials.side, lateral_3d: letter.materials.petg },
        insumos_por_parte: byPart,
        observacao: "Use null nos insumos para ficar com o padrão das configurações.",
      },
      instalacao: {
        posicoes: install.positions.map((p, i) => ({ indice: i, nome: p.name })),
        superficies: install.surfaces.map((s, i) => ({ indice: i, nome: s.name })),
        equipamentos: install.equipment.map((e, i) => ({ indice: i, nome: e.name, diaria: e.dailyRate })),
        risco: { BAIXO: "até 2 m, interno", MEDIO: "acima de 2 m", ALTO: "sobre calçada ou perto de rede elétrica", CRITICO: "sobre via pública ou acima de 8 m" },
      },
    };
  },
);

function system(today: string) {
  return `Você trabalha numa empresa de comunicação visual (corte a laser em acrílico, neon LED, letra caixa, placas, adesivos e instalação). Datas em dd/mm/aaaa. Hoje é ${today}.

Sua tarefa: ler o pedido de um cliente (mensagem de WhatsApp, e-mail ou anotação de visita) e montar um RASCUNHO de orçamento que o dono vai revisar antes de enviar.

Passos:
1. Chame opcoes_calculadoras e listar_modelos_produto. Se o pedido tem nome, telefone ou empresa do cliente, chame buscar_clientes para ver se ele já existe (use o id dele; se não existir, id null).
2. Monte os itens:
   - Letra caixa → tipo LETRA_CAIXA com o objeto "letra" (texto exato das letras, altura em cm, fonte pelo índice, profundidade 5 a 10 cm se não informada, iluminação). Se o cliente falar em impressão 3D ou PETG, fabricacao IMPRESSAO_3D.
   - Instalação (se o cliente pedir para instalar, ou se é fachada/letreiro externo) → item separado tipo INSTALACAO com o objeto "instalacao". Estime peças e área pelo que vai ser instalado. Altura acima de 4 m pede plataforma ou andaime; ajuste o risco conforme a altura e o local.
   - Placas, neon, adesivos e outros → tipo PRODUTO com produto_id de um modelo parecido e as medidas em cm (largura_cm, altura_cm) e/ou metros_lineares (neon).
   - Aluguel de equipamento (letreiro neon para festa, painel, totem por alguns dias) → tipo LOCACAO com "servico" (nome do equipamento e dias). O preço da diária é definido pelo dono: anote em premissas que falta conferir a diária.
   - Serviço feito por outra empresa (montagem terceirizada, pintura, solda, serralheria) → tipo TERCEIRIZADO com "servico".nome. O custo do terceiro é preenchido pelo dono: anote em premissas.
   - Corte a laser de material de outra empresa ou cliente (só o serviço de corte) → tipo CORTE_TERCEIROS com "servico".metros_corte estimado.
   - Campos que não se aplicam ao tipo ficam null.
   - Se o pedido trouxer desenho, foto ou planta, use as medidas e o texto que aparecem neles.
3. Quando faltar informação, assuma um valor comum e razoável, anote em "premissas" (ex.: "Altura das letras: 40 cm (não informada)") e coloque a pergunta correspondente em "perguntas_ao_cliente".
4. Se o pedido disser que o cliente veio por indicação (cerimonialista, arquiteto, decorador...), chame listar_parceiros e preencha parceiro_id; senão null.
5. Título curto do orçamento (ex.: "Fachada Café Aurora: letra caixa + instalação"). prazo_dias = prazo de produção em dias úteis se o cliente pediu, senão null.

Não invente preços: o sistema calcula. Responda só com o JSON pedido.`;
}

type Attachment = { name: string; mime: string; data: Buffer };

const IMAGE_MIME = ["image/png", "image/jpeg", "image/gif", "image/webp"];
/** Imagens e PDFs que o modelo consegue ler (o resto só vai anexado ao orçamento). */
export function readableByModel(a: { mime: string; size: number }) {
  if (IMAGE_MIME.includes(a.mime)) return a.size <= 5 * 1024 * 1024;
  if (a.mime === "application/pdf") return a.size <= 20 * 1024 * 1024;
  return false;
}

/** Roda o agente e grava o rascunho. Devolve o id do orçamento criado. */
export async function draftQuoteFromRequest(request: string, userId: number, files: Attachment[] = []) {
  const blocks: AgentContent[] = [];
  for (const f of files.filter((f) => readableByModel({ mime: f.mime, size: f.data.length }))) {
    const data = f.data.toString("base64");
    if (f.mime === "application/pdf") blocks.push({ type: "document", source: { type: "base64", media_type: "application/pdf", data }, title: f.name });
    else blocks.push({ type: "image", source: { type: "base64", media_type: f.mime as "image/png", data } });
  }
  const text = `Pedido do cliente:\n\n${request || "(sem texto: use os arquivos anexos)"}${files.length ? `\n\nArquivos enviados pelo cliente: ${files.map((f) => f.name).join(", ")}` : ""}`;
  const r = await runAgent({
    agent: "ORCAMENTO",
    system: system(todayISO()),
    messages: [{ role: "user", content: [...blocks, { type: "text", text }] }],
    tools: [opcoesCalculadoras, listarModelos, buscarClientes, buscarInsumos, listarParceiros],
    format: QUOTE_DRAFT_SCHEMA,
    effort: "high",
    input: request + (files.length ? `\n[anexos: ${files.map((f) => f.name).join(", ")}]` : ""),
    userId,
    maxSteps: 10,
  });
  if (r.status !== "OK" || !r.result) return { error: r.text, runId: r.runId };
  const draft = r.result as QuoteDraft;
  const saved = await saveDraft(draft, userId);
  if ("error" in saved) return { error: saved.error, runId: r.runId };
  await db.update(schema.agentRuns).set({ result: { ...draft, orcamento_id: saved.id } }).where(eq(schema.agentRuns.id, r.runId));
  return { id: saved.id, runId: r.runId, costUsd: r.costUsd };
}

export async function saveDraft(d: QuoteDraft, userId: number) {
  let customerId = d.cliente.id ?? 0;
  if (customerId) {
    const [c] = await db.select({ id: schema.customers.id }).from(schema.customers).where(eq(schema.customers.id, customerId));
    if (!c) customerId = 0;
  }
  if (!customerId) {
    const [c] = await db
      .insert(schema.customers)
      .values({ name: d.cliente.nome?.trim() || "Cliente a identificar", phone: d.cliente.telefone, email: d.cliente.email, city: d.cliente.cidade, notes: "Criado pelo agente de orçamento" })
      .returning({ id: schema.customers.id });
    customerId = c.id;
  }
  const [s] = await db.select().from(schema.settings).where(eq(schema.settings.id, 1));
  const ps = toPricingSettings(s);
  const { letter, install } = await getCalcConfigs();
  const products = await db.select().from(schema.products);
  const prodById = new Map(products.map((p) => [p.id, p]));
  const mats = await db.select().from(schema.materials);
  const matById = new Map(mats.map((m) => [m.id, m]));
  const okMat = (id: number | null) => (id && matById.get(id)?.active ? id : null);
  const clampIdx = (i: number, len: number) => (Number.isInteger(i) && i >= 0 && i < len ? i : 0);
  const pos = (v: number | null | undefined) => (v != null && Number.isFinite(v) && v > 0 ? v : 0);

  const items: QuotePayload["items"] = [];
  for (const it of d.itens) {
    const base = { description: it.descricao || "Item", quantity: pos(it.quantidade) || 1, widthCm: 0, heightCm: 0, linearM: 0, machineMinutes: 0, laborMinutes: 0, extraCost: 0, marginPercent: ps.marginPercent, materials: [] };
    if (it.tipo === "LETRA_CAIXA" && it.letra) {
      const def = defaultLetterInput(letter);
      const l = it.letra;
      const side = okMat(l.lateral_insumo_id) ?? (l.fabricacao === "IMPRESSAO_3D" ? letter.materials.petg ?? def.sideMaterialId : def.sideMaterialId);
      items.push({
        ...base, productId: null, type: "LETRA_CAIXA",
        calc: { kind: "LETRA_CAIXA", input: { ...def, text: l.texto, letterCount: 0, heightCm: pos(l.altura_cm) || def.heightCm, fontIndex: clampIdx(l.fonte_indice, letter.fonts.length), depthCm: pos(l.profundidade_cm) || def.depthCm, lighting: l.iluminacao, fabrication: l.fabricacao, paintSide: l.pintar_lateral, frontMaterialId: okMat(l.frente_insumo_id) ?? def.frontMaterialId, backMaterialId: okMat(l.fundo_insumo_id) ?? def.backMaterialId, sideMaterialId: side } },
      });
    } else if (it.tipo === "INSTALACAO" && it.instalacao) {
      const i = it.instalacao;
      const def = defaultInstallInput(install);
      items.push({
        ...base, productId: null, type: "INSTALACAO",
        calc: { kind: "INSTALACAO", input: { ...def, distanceKm: pos(i.distancia_km), heightM: pos(i.altura_m), positionIndex: clampIdx(i.posicao_indice, install.positions.length), surfaceIndex: clampIdx(i.superficie_indice, install.surfaces.length), pieces: pos(i.pecas) || 1, areaM2: pos(i.area_m2), risk: i.risco, schedule: i.horario, team: Math.max(1, Math.round(i.equipe || 2)), equipmentIndex: clampIdx(i.equipamento_indice, install.equipment.length), equipmentDays: pos(i.dias_equipamento) || (i.equipamento_indice ? 1 : 0), electricalM: pos(i.eletrica_m), fees: 0 } },
      });
    } else if (it.tipo === "LOCACAO") {
      const input = { ...defaultRentalInput(), equipment: it.servico?.nome ?? it.descricao, days: pos(it.servico?.dias) || 1 };
      items.push({ ...base, productId: null, type: "LOCACAO", calc: { kind: "LOCACAO", input }, description: `${base.description} (conferir diária)` });
    } else if (it.tipo === "TERCEIRIZADO") {
      const input = { ...defaultOutsourcedInput(), service: it.servico?.nome ?? it.descricao };
      items.push({ ...base, productId: null, type: "TERCEIRIZADO", calc: { kind: "TERCEIRIZADO", input }, description: `${base.description} (preencher custo do terceiro)` });
    } else if (it.tipo === "CORTE_TERCEIROS") {
      const input = { ...defaultCutServiceInput(), cutMeters: pos(it.servico?.metros_corte) };
      items.push({ ...base, productId: null, type: "CORTE_TERCEIROS", calc: { kind: "CORTE_TERCEIROS", input } });
    } else {
      const p = it.produto_id ? prodById.get(it.produto_id) : undefined;
      const dims = { quantity: base.quantity, widthCm: pos(it.largura_cm), heightCm: pos(it.altura_cm), linearM: pos(it.metros_lineares) };
      if (p) {
        const row = { ...p, materials: p.materials } as unknown as ProductRow;
        const calc = itemFromProduct(row, new Map(mats.map((m) => [m.id, { id: m.id, name: m.name, unit: m.unit, unitCost: m.unitCost }])), dims, ps.marginPercent);
        items.push({ ...base, ...dims, productId: p.id, type: p.type, calc: null, machineMinutes: calc.machineMinutes, laborMinutes: calc.laborMinutes, marginPercent: calc.marginPercent, materials: calc.materials.map((m) => ({ materialId: m.materialId, basis: m.basis, factor: m.factor })) });
      } else {
        items.push({ ...base, ...dims, productId: null, type: "OUTRO", calc: null, description: `${base.description} (sem modelo: preencher custo)` });
      }
    }
  }
  if (!items.length) return { error: "O agente não encontrou itens no pedido. Confira o texto." };
  const notes = [
    d.premissas.length ? `Premissas do rascunho (IA):\n${d.premissas.map((p) => `- ${p}`).join("\n")}` : "",
    d.perguntas_ao_cliente.length ? `Perguntar ao cliente:\n${d.perguntas_ao_cliente.map((p) => `- ${p}`).join("\n")}` : "",
  ].filter(Boolean).join("\n\n");
  const [partner] = d.parceiro_id ? await db.select().from(schema.partners).where(eq(schema.partners.id, d.parceiro_id)) : [];
  return persistQuote(
    {
      customerId,
      title: d.titulo.slice(0, 200),
      deliveryDays: d.prazo_dias ?? undefined,
      internalNotes: notes,
      discount: 0,
      items,
      validUntil: "",
      partnerId: partner?.id ?? null,
      partnerCommissionPercent: partner ? Number(partner.commissionPercent) : 0,
    },
    userId,
  );
}
