/** Dados fiscais: sugestões e conferência antes de emitir nota (a emissão em si ainda não foi escolhida). */

export const TAX_REGIME_LABEL: Record<string, string> = {
  MEI: "MEI",
  SIMPLES: "Simples Nacional",
  PRESUMIDO: "Lucro Presumido",
  REAL: "Lucro Real",
};

/** Sugestões iniciais por tipo de produto. Confirme com o contador antes de emitir. */
export const FISCAL_SUGGESTION: Record<string, { ncm?: string; cfop?: string; serviceCode?: string; note: string }> = {
  NEON_LED: { ncm: "9405.61.00", cfop: "5101", note: "Letreiro luminoso com LED (mercadoria, NF-e)." },
  LETRA_CAIXA: { ncm: "9405.61.00", cfop: "5101", note: "Letra caixa iluminada = luminoso (NF-e). Sem LED, costuma ir como 3926.90.90." },
  CORTE_LASER: { ncm: "3926.90.90", cfop: "5101", note: "Peça de acrílico cortada (outras obras de plástico)." },
  PLACA: { ncm: "3926.90.90", cfop: "5101", serviceCode: "24.01", note: "Placa vendida pronta = NF-e; feita sob encomenda para o cliente final costuma ser serviço 24.01 (NFS-e)." },
  ADESIVO: { serviceCode: "24.01", note: "Item 24.01 da LC 116: placas, sinalização visual, banners, adesivos (NFS-e)." },
  INSTALACAO: { serviceCode: "24.01", note: "Instalação de sinalização visual, normalmente junto do 24.01 (NFS-e). Alguns municípios usam 14.06." },
  LOCACAO: { note: "Locação de bens móveis não é serviço da LC 116 (não tem ISS): emite-se recibo/fatura de locação. Confirme com o contador." },
  TERCEIRIZADO: { serviceCode: "24.01", note: "Revenda de serviço de terceiro: confirme com o contador se entra no 24.01 ou no código do serviço prestado." },
  CORTE_TERCEIROS: { serviceCode: "14.05", note: "Corte sob encomenda em material do cliente costuma ser industrialização por encomenda (ISS 14.05). Confirme com o contador." },
  OUTRO: { note: "Defina com o contador." },
};

export const onlyDigits = (v: string | null | undefined) => (v ?? "").replace(/\D/g, "");

/** Formata NCM digitado só com números (8 dígitos) como 0000.00.00. */
export function formatNcm(v: string | null | undefined) {
  const d = onlyDigits(v);
  if (d.length !== 8) return (v ?? "").trim() || null;
  return `${d.slice(0, 4)}.${d.slice(4, 6)}.${d.slice(6)}`;
}

/** CPF (11) ou CNPJ (14) com dígitos verificadores corretos. */
export function validDocument(v: string | null | undefined) {
  const d = onlyDigits(v);
  if (d.length === 11) {
    if (/^(\d)\1+$/.test(d)) return false;
    const calc = (n: number) => {
      let s = 0;
      for (let i = 0; i < n; i++) s += Number(d[i]) * (n + 1 - i);
      const r = (s * 10) % 11;
      return r === 10 ? 0 : r;
    };
    return calc(9) === Number(d[9]) && calc(10) === Number(d[10]);
  }
  if (d.length === 14) {
    if (/^(\d)\1+$/.test(d)) return false;
    const calc = (n: number) => {
      const w = n === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
      const s = w.reduce((acc, x, i) => acc + x * Number(d[i]), 0);
      const r = s % 11;
      return r < 2 ? 0 : 11 - r;
    };
    return calc(12) === Number(d[12]) && calc(13) === Number(d[13]);
  }
  return false;
}

type CustomerFiscal = { document: string | null; address: string | null; city: string | null; state: string | null; zipCode: string | null };

/** O que falta no cliente para emitir nota. */
export function customerFiscalGaps(c: CustomerFiscal) {
  const gaps: string[] = [];
  if (!onlyDigits(c.document)) gaps.push("CPF/CNPJ");
  else if (!validDocument(c.document)) gaps.push("CPF/CNPJ válido");
  if (!c.address) gaps.push("endereço");
  if (!c.city) gaps.push("cidade");
  if (!c.state) gaps.push("UF");
  if (onlyDigits(c.zipCode).length !== 8) gaps.push("CEP");
  return gaps;
}

/** O que falta no produto: mercadoria precisa de NCM e CFOP; serviço, do código LC 116. */
export function productFiscalGaps(p: { ncm: string | null; cfop: string | null; serviceCode: string | null }) {
  if (p.serviceCode) return [];
  const gaps: string[] = [];
  if (onlyDigits(p.ncm).length !== 8) gaps.push("NCM (ou código de serviço)");
  if (onlyDigits(p.cfop).length !== 4) gaps.push("CFOP");
  return gaps;
}
