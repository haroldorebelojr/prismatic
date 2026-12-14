const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const num = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 4 });
const dateFmt = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo" });

export const money = (v: number | string | null | undefined) => brl.format(Number(v ?? 0));
export const number = (v: number | string | null | undefined) => num.format(Number(v ?? 0));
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

export const ROLE_LABEL: Record<string, string> = { ADMIN: "Administrador", VENDAS: "Vendas", PRODUCAO: "Produção" };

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
