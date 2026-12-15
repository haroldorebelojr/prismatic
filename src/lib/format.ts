const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const num = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 4 });
const dateFmt = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo" });

export const money = (v: number | string | null | undefined) => brl.format(Number(v ?? 0));
export const number = (v: number | string | null | undefined) => num.format(Number(v ?? 0));
const dateTimeFmt = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });
export const dateTimeBR = (v: Date | string | null | undefined) => (v ? dateTimeFmt.format(new Date(v)) : "");
export const dateBR = (v: Date | string | null | undefined) => {
  if (!v) return "";
  const d = typeof v === "string" ? new Date(v.length === 10 ? `${v}T12:00:00` : v) : v;
  return dateFmt.format(d);
};

export const UNIT_LABEL: Record<string, string> = { M2: "m²", M: "m", UN: "un", KG: "kg", L: "L" };

export const PRODUCT_TYPE_LABEL: Record<string, string> = {
  CORTE_LASER: "Corte a laser",
  NEON_LED: "Neon LED",
  LETRA_CAIXA: "Letra caixa",
  PLACA: "Placa / fachada",
  ADESIVO: "Adesivo",
  INSTALACAO: "Instalação",
  LOCACAO: "Locação de equipamento",
  TERCEIRIZADO: "Serviço terceirizado",
  CORTE_TERCEIROS: "Corte para terceiros",
  OUTRO: "Outro",
};

export const QUOTE_STATUS_LABEL: Record<string, string> = {
  RASCUNHO: "Rascunho",
  ENVIADO: "Enviado",
  APROVADO: "Aprovado",
  RECUSADO: "Recusado",
  CANCELADO: "Cancelado",
};

export const QUOTE_STATUS_COLOR: Record<string, string> = {
  RASCUNHO: "bg-slate-100 text-slate-700",
  ENVIADO: "bg-blue-100 text-blue-800",
  APROVADO: "bg-emerald-100 text-emerald-800",
  RECUSADO: "bg-rose-100 text-rose-800",
  CANCELADO: "bg-zinc-200 text-zinc-600",
};

export const ROLE_LABEL: Record<string, string> = { ADMIN: "Gestor", VENDAS: "Operador de orçamento", PRODUCAO: "Produção" };

/** Aceita "12,50", "1.234,56" ou "12.5". Vazio vira null. */
export function parseDecimal(v: FormDataEntryValue | null | undefined): number | null {
  if (v == null) return null;
  let s = String(v).trim();
  if (!s) return null;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Data de hoje + N dias, no formato AAAA-MM-DD. */
export function isoDatePlusDays(days: number) {
  return new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
}

export const PRODUCTION_STATUS_LABEL: Record<string, string> = {
  AGUARDANDO: "Aguardando",
  PRODUCAO: "Em produção",
  ACABAMENTO: "Acabamento",
  PRONTO: "Pronto",
  INSTALACAO: "Instalação",
  ENTREGUE: "Entregue",
  CANCELADO: "Cancelado",
};
export const PRODUCTION_STATUS_COLOR: Record<string, string> = {
  AGUARDANDO: "bg-slate-100 text-slate-700",
  PRODUCAO: "bg-blue-100 text-blue-800",
  ACABAMENTO: "bg-violet-100 text-violet-800",
  PRONTO: "bg-emerald-100 text-emerald-800",
  INSTALACAO: "bg-amber-100 text-amber-800",
  ENTREGUE: "bg-zinc-200 text-zinc-700",
  CANCELADO: "bg-rose-100 text-rose-700",
};
/** Fluxo normal da oficina (cancelado fica fora). */
export const PRODUCTION_FLOW = ["AGUARDANDO", "PRODUCAO", "ACABAMENTO", "PRONTO", "INSTALACAO", "ENTREGUE"] as const;

export const PURCHASE_STATUS_LABEL: Record<string, string> = {
  RASCUNHO: "Rascunho",
  ENVIADO: "Enviado",
  PARCIAL: "Recebido em parte",
  RECEBIDO: "Recebido",
  CANCELADO: "Cancelado",
};
export const PURCHASE_STATUS_COLOR: Record<string, string> = {
  RASCUNHO: "bg-slate-100 text-slate-700",
  ENVIADO: "bg-blue-100 text-blue-800",
  PARCIAL: "bg-amber-100 text-amber-800",
  RECEBIDO: "bg-emerald-100 text-emerald-800",
  CANCELADO: "bg-zinc-200 text-zinc-600",
};

export const MOVEMENT_LABEL: Record<string, string> = {
  COMPRA: "Compra",
  PRODUCAO: "Produção",
  ESTORNO: "Estorno",
  AJUSTE: "Ajuste (contagem)",
  ENTRADA: "Entrada avulsa",
  SAIDA: "Saída avulsa",
  SALDO_INICIAL: "Saldo inicial",
};

export const STOCK_STATUS_LABEL = { OK: "Ok", BAIXO: "Abaixo do mínimo", FALTA: "Falta para produção" } as const;
export const STOCK_STATUS_COLOR = { OK: "bg-emerald-50 text-emerald-700", BAIXO: "bg-amber-100 text-amber-800", FALTA: "bg-rose-100 text-rose-800" } as const;

/** Hoje (fuso de São Paulo) como AAAA-MM-DD. */
export function todayISO() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

export const ENTRY_STATUS_LABEL: Record<string, string> = { ABERTO: "Em aberto", PARCIAL: "Pago em parte", PAGO: "Pago", CANCELADO: "Cancelado" };
export const ENTRY_STATUS_COLOR: Record<string, string> = {
  ABERTO: "bg-blue-100 text-blue-800",
  PARCIAL: "bg-amber-100 text-amber-800",
  PAGO: "bg-emerald-100 text-emerald-800",
  CANCELADO: "bg-zinc-200 text-zinc-600",
};
export const ACCOUNT_KIND_LABEL: Record<string, string> = { CAIXA: "Caixa", BANCO: "Banco", CARTAO: "Cartão / maquininha" };
export const DELIVERY_KIND_LABEL: Record<string, string> = { ENTREGA: "Entrega", INSTALACAO: "Instalação", RETIRADA: "Retirada", VISITA: "Visita técnica" };
export const DELIVERY_STATUS_LABEL: Record<string, string> = { AGENDADA: "Agendada", EM_ROTA: "Em rota", CONCLUIDA: "Concluída", CANCELADA: "Cancelada" };
export const DELIVERY_STATUS_COLOR: Record<string, string> = {
  AGENDADA: "bg-blue-100 text-blue-800",
  EM_ROTA: "bg-amber-100 text-amber-800",
  CONCLUIDA: "bg-emerald-100 text-emerald-800",
  CANCELADA: "bg-zinc-200 text-zinc-600",
};
export const ACTIVITY_OPTIONS = ["Arte e projeto", "Corte a laser", "Impressão 3D", "Montagem", "Elétrica e LED", "Pintura e acabamento", "Instalação", "Entrega", "Outros"];

/** Mês atual (AAAA-MM) no fuso de São Paulo. */
export const monthISO = () => todayISO().slice(0, 7);
export const monthLabel = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, 15)));
};
