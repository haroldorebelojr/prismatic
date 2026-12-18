/**
 * Site institucional: textos editáveis, serviços e as perguntas do pedido de orçamento.
 * Puro (sem banco), para ser usado no site, no sistema e nos testes.
 */

export type SiteConfig = {
  /** frase grande do topo */
  headline: string;
  /** texto de apoio do topo */
  subheadline: string;
  /** "Quem somos" */
  about: string;
  /** cidade / região atendida */
  serviceArea: string;
  /** WhatsApp com DDD, só números ou formatado */
  whatsapp: string;
  /** @usuario ou link */
  instagram: string;
  /** horário de atendimento */
  hours: string;
  /** link do Google Maps */
  mapsUrl: string;
  /** números de destaque */
  yearsActive: string;
  projectsDone: string;
  /** e-mail que recebe aviso de novo pedido (vazio = e-mail da empresa) */
  leadNotifyEmail: string;
};

export const SITE_DEFAULTS: SiteConfig = {
  headline: "Transformamos luz em identidade.",
  subheadline:
    "Neon LED, letra caixa, acrílico cortado a laser e sinalização sob medida. Do desenho à instalação, com acabamento de estúdio.",
  about:
    "Somos um estúdio de comunicação visual que une design, fabricação digital e instalação. Cortamos a laser, imprimimos em 3D, montamos LED e instalamos — tudo na nossa própria oficina, para que cada peça saia exatamente como foi pensada.",
  serviceArea: "Campinas e região",
  whatsapp: "",
  instagram: "",
  hours: "Seg. a sex., 8h às 18h · Sáb., 8h às 12h",
  mapsUrl: "",
  yearsActive: "10+",
  projectsDone: "1.500+",
  leadNotifyEmail: "",
};

export function siteConfig(saved: Partial<SiteConfig> | null | undefined): SiteConfig {
  const out = { ...SITE_DEFAULTS };
  for (const k of Object.keys(SITE_DEFAULTS) as (keyof SiteConfig)[]) {
    const v = saved?.[k];
    if (typeof v === "string") out[k] = v;
  }
  return out;
}

export const SITE_CONFIG_LABELS: Record<keyof SiteConfig, string> = {
  headline: "Frase principal (topo do site)",
  subheadline: "Texto de apoio do topo",
  about: "Quem somos",
  serviceArea: "Região atendida",
  whatsapp: "WhatsApp (com DDD)",
  instagram: "Instagram (@usuario)",
  hours: "Horário de atendimento",
  mapsUrl: "Link do Google Maps",
  yearsActive: "Anos de mercado (ex.: 10+)",
  projectsDone: "Projetos entregues (ex.: 1.500+)",
  leadNotifyEmail: "E-mail que recebe os pedidos do site",
};

/** Link do WhatsApp (wa.me) a partir do número digitado; vazio se não houver número. */
export function whatsappLink(phone: string, text?: string) {
  let digits = phone.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length <= 11) digits = `55${digits}`;
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function instagramLink(handle: string) {
  const h = handle.trim();
  if (!h) return "";
  if (/^https?:\/\//.test(h)) return h;
  return `https://instagram.com/${h.replace(/^@/, "")}`;
}

/* ------------------------------------------------------------------ serviços */

export type FieldDef =
  | { key: string; label: string; kind: "text"; placeholder?: string; required?: boolean }
  | { key: string; label: string; kind: "choice"; options: string[]; required?: boolean }
  | { key: string; label: string; kind: "number"; unit: string; placeholder?: string };

export type ServiceDef = {
  key: ServiceKey;
  name: string;
  short: string;
  pitch: string;
  features: string[];
  /** perguntas do passo "Detalhes" no pedido de orçamento */
  fields: FieldDef[];
  accent: string;
};

export const SERVICE_KEYS = ["NEON", "LETRA_CAIXA", "ACRILICO", "SINALIZACAO", "FACHADA", "EVENTOS"] as const;
export type ServiceKey = (typeof SERVICE_KEYS)[number];

export const SERVICES: ServiceDef[] = [
  {
    key: "NEON",
    name: "Neon LED",
    short: "Letreiros que brilham sem esquentar",
    pitch: "Frases, logos e desenhos em neon de LED flexível sobre acrílico cristal. Consumo baixo, vida longa e cor exata da sua marca.",
    features: ["Qualquer frase ou logo", "Base em acrílico cortado no contorno", "Dimmer e controle remoto", "Uso interno ou externo"],
    accent: "#ff3d9a",
    fields: [
      { key: "texto", label: "Frase ou desenho", kind: "text", placeholder: "Ex.: Good vibes only", required: true },
      { key: "largura", label: "Largura aproximada", kind: "number", unit: "cm", placeholder: "80" },
      { key: "cor", label: "Cor do neon", kind: "choice", options: ["Rosa", "Azul gelo", "Branco quente", "Verde", "Amarelo", "Vermelho", "Roxo", "Mais de uma cor"] },
      { key: "uso", label: "Onde vai ficar", kind: "choice", options: ["Parede interna", "Vitrine", "Área externa", "Evento (locação)"] },
      { key: "fixacao", label: "Fixação", kind: "choice", options: ["Parede", "Suspenso", "Pé de apoio", "Ainda não sei"] },
    ],
  },
  {
    key: "LETRA_CAIXA",
    name: "Letra caixa",
    short: "Sua marca em volume, de dia e de noite",
    pitch: "Letras em ACM, acrílico, PETG impresso em 3D ou inox, com iluminação frontal ou backlight. Projeto, fabricação e instalação em altura.",
    features: ["Frontal, backlight ou sem luz", "ACM, acrílico, PETG 3D, inox", "Instalação com plataforma", "Projeto em 3D antes de produzir"],
    accent: "#ffb020",
    fields: [
      { key: "texto", label: "Texto ou nome da marca", kind: "text", placeholder: "Ex.: Café Aurora", required: true },
      { key: "altura", label: "Altura das letras", kind: "number", unit: "cm", placeholder: "40" },
      { key: "luz", label: "Iluminação", kind: "choice", options: ["Frontal", "Backlight (luz por trás)", "Frontal + backlight", "Sem iluminação"] },
      { key: "material", label: "Acabamento", kind: "choice", options: ["ACM", "Acrílico", "PETG (impressão 3D)", "Inox / dourado", "Quero sugestão"] },
      { key: "instalacao", label: "Instalação", kind: "choice", options: ["Até 3 m de altura", "De 3 a 6 m", "Acima de 6 m", "Sem instalação"] },
    ],
  },
  {
    key: "ACRILICO",
    name: "Acrílico a laser",
    short: "Precisão de décimo de milímetro",
    pitch: "Displays, placas, troféus, peças de decoração e brindes cortados e gravados a laser, com acabamento polido nas bordas.",
    features: ["Corte e gravação a laser", "Cristal, espelhado, colorido", "Displays e expositores", "Pequenas e grandes tiragens"],
    accent: "#38d9ff",
    fields: [
      { key: "peca", label: "O que você precisa", kind: "choice", options: ["Display / expositor", "Placa", "Troféu / premiação", "Decoração", "Brindes / chaveiros", "Outro"] },
      { key: "quantidade", label: "Quantidade", kind: "number", unit: "un", placeholder: "10" },
      { key: "medidas", label: "Medidas aproximadas", kind: "text", placeholder: "Ex.: 30 × 20 cm" },
      { key: "acabamento", label: "Acrílico", kind: "choice", options: ["Cristal", "Espelhado", "Colorido", "Leitoso", "Quero sugestão"] },
    ],
  },
  {
    key: "SINALIZACAO",
    name: "Sinalização",
    short: "Quem chega, encontra",
    pitch: "Placas de porta, wayfinding, totens, rotas de fuga e sinalização de segurança para empresas, clínicas, escolas e condomínios.",
    features: ["Projeto de wayfinding", "Normas de segurança", "Braille e acessibilidade", "Totens e placas suspensas"],
    accent: "#7cff6b",
    fields: [
      { key: "tipo", label: "Tipo de sinalização", kind: "choice", options: ["Placas de porta", "Wayfinding / direcional", "Segurança e rota de fuga", "Totem", "Tudo isso"] },
      { key: "quantidade", label: "Quantidade de peças", kind: "number", unit: "un", placeholder: "20" },
      { key: "local", label: "Tipo de local", kind: "choice", options: ["Empresa / escritório", "Clínica / hospital", "Escola", "Condomínio", "Loja", "Outro"] },
    ],
  },
  {
    key: "FACHADA",
    name: "Fachadas",
    short: "A primeira impressão, em escala",
    pitch: "Fachadas em ACM, painéis luminosos, lonas e adesivação de vitrines. Levantamento no local, projeto e instalação.",
    features: ["Levantamento no local", "ACM e painéis luminosos", "Adesivos e vitrines", "Visita técnica gratuita"],
    accent: "#9b6bff",
    fields: [
      { key: "medidas", label: "Tamanho da fachada", kind: "text", placeholder: "Ex.: 6 m × 1,2 m" },
      { key: "tipo", label: "O que imagina", kind: "choice", options: ["ACM com letra caixa", "Painel luminoso", "Lona", "Adesivo / vitrine", "Quero sugestão"] },
      { key: "altura", label: "Altura do ponto mais alto", kind: "choice", options: ["Até 3 m", "De 3 a 6 m", "Acima de 6 m"] },
    ],
  },
  {
    key: "EVENTOS",
    name: "Eventos",
    short: "Cenários que viram foto",
    pitch: "Neons para casamentos e festas, painéis, topos de bolo, nomes em acrílico e cenografia — para comprar ou alugar.",
    features: ["Locação de neons", "Nomes e monogramas", "Topos de bolo e lembranças", "Parceria com cerimonialistas"],
    accent: "#ff6b3d",
    fields: [
      { key: "evento", label: "Tipo de evento", kind: "choice", options: ["Casamento", "Aniversário / 15 anos", "Corporativo", "Feira / estande", "Outro"] },
      { key: "data", label: "Data do evento", kind: "text", placeholder: "dd/mm/aaaa" },
      { key: "modalidade", label: "Quer", kind: "choice", options: ["Alugar", "Comprar", "Ainda não sei"] },
      { key: "itens", label: "O que procura", kind: "text", placeholder: "Ex.: neon com os nomes + topo de bolo" },
    ],
  },
];

export const SERVICE_BY_KEY = Object.fromEntries(SERVICES.map((s) => [s.key, s])) as Record<ServiceKey, ServiceDef>;
export const isServiceKey = (v: unknown): v is ServiceKey => typeof v === "string" && (SERVICE_KEYS as readonly string[]).includes(v);

export const LEAD_STATUS = ["NOVO", "EM_CONTATO", "ORCADO", "ARQUIVADO"] as const;
export type LeadStatus = (typeof LEAD_STATUS)[number];
export const LEAD_STATUS_LABEL: Record<LeadStatus, string> = { NOVO: "Novo", EM_CONTATO: "Em contato", ORCADO: "Orçado", ARQUIVADO: "Arquivado" };
export const LEAD_STATUS_COLOR: Record<LeadStatus, string> = {
  NOVO: "bg-fuchsia-100 text-fuchsia-800",
  EM_CONTATO: "bg-amber-100 text-amber-800",
  ORCADO: "bg-emerald-100 text-emerald-800",
  ARQUIVADO: "bg-slate-100 text-slate-600",
};

export const DEADLINES = ["O quanto antes", "Até 15 dias", "Até 30 dias", "Sem pressa"];
export const BUDGETS = ["Até R$ 500", "R$ 500 a 2 mil", "R$ 2 a 5 mil", "R$ 5 a 15 mil", "Acima de R$ 15 mil", "Prefiro não dizer"];

/**
 * Converte as respostas do passo a passo em pares rótulo/valor, só com perguntas conhecidas
 * do serviço e valores válidos (escolhas fora da lista são descartadas).
 */
export function leadDetails(service: ServiceKey, answers: Record<string, unknown>) {
  const out: { label: string; value: string }[] = [];
  for (const f of SERVICE_BY_KEY[service].fields) {
    const raw = answers[f.key];
    if (typeof raw !== "string") continue;
    const v = raw.trim().slice(0, 200);
    if (!v) continue;
    if (f.kind === "choice" && !f.options.includes(v)) continue;
    if (f.kind === "number") {
      const n = Number(v.replace(",", "."));
      if (!Number.isFinite(n) || n <= 0 || n > 100000) continue;
      out.push({ label: f.label, value: `${String(n).replace(".", ",")} ${f.unit}` });
      continue;
    }
    out.push({ label: f.label, value: v });
  }
  return out;
}

/** Campos obrigatórios do serviço que ficaram vazios. */
export function missingRequired(service: ServiceKey, answers: Record<string, unknown>) {
  return SERVICE_BY_KEY[service].fields.filter((f) => "required" in f && f.required && !String(answers[f.key] ?? "").trim()).map((f) => f.label);
}

export function slugify(text: string) {
  return (
    text
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "trabalho"
  );
}

/** Texto do resumo do pedido (vai no e-mail de aviso e nas observações do orçamento). */
export function leadSummary(lead: {
  service: string;
  details: { label: string; value: string }[];
  description?: string | null;
  deadline?: string | null;
  budget?: string | null;
  city?: string | null;
}) {
  const s = isServiceKey(lead.service) ? SERVICE_BY_KEY[lead.service].name : lead.service;
  const lines = [`Serviço: ${s}`, ...lead.details.map((d) => `${d.label}: ${d.value}`)];
  if (lead.city) lines.push(`Cidade: ${lead.city}`);
  if (lead.deadline) lines.push(`Prazo: ${lead.deadline}`);
  if (lead.budget) lines.push(`Investimento: ${lead.budget}`);
  if (lead.description) lines.push("", lead.description);
  return lines.join("\n");
}
