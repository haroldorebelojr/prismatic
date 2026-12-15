/** Regras puras do financeiro e do RH. */

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function statusAfterPayment(amount: number, paid: number): "ABERTO" | "PARCIAL" | "PAGO" {
  if (paid >= amount - 0.005) return "PAGO";
  if (paid > 0.005) return "PARCIAL";
  return "ABERTO";
}

/** Divide em N parcelas em centavos; a diferença de arredondamento vai na primeira. */
export function splitInstallments(total: number, n: number) {
  const k = Math.max(1, Math.round(n));
  const cents = Math.round(total * 100);
  const base = Math.floor(cents / k);
  return Array.from({ length: k }, (_, i) => (base + (i === 0 ? cents - base * k : 0)) / 100);
}

/** Soma meses mantendo o dia (31/01 + 1 mês = 28/02). */
export function addMonths(iso: string, months: number) {
  const [y, m, d] = iso.split("-").map(Number);
  const target = new Date(Date.UTC(y, m - 1 + months, 1, 12));
  const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0, 12)).getUTCDate();
  target.setUTCDate(Math.min(d, last));
  return target.toISOString().slice(0, 10);
}

/** Entrada na aprovação e saldo na entrega. */
export function quoteReceivables(total: number, downPercent: number, approvalDate: string, deliveryDate: string | null) {
  const pct = Math.min(100, Math.max(0, downPercent));
  const down = round2((total * pct) / 100);
  const rest = round2(total - down);
  const parts: { label: string; amount: number; dueDate: string }[] = [];
  if (down > 0) parts.push({ label: pct === 100 ? "pagamento" : `entrada ${pct.toLocaleString("pt-BR")}%`, amount: down, dueDate: approvalDate });
  if (rest > 0) parts.push({ label: "saldo na entrega", amount: rest, dueDate: deliveryDate ?? approvalDate });
  return parts;
}

/** Custo real da hora de um funcionário: (pagamento + encargos) ÷ horas do mês. */
export function hourlyCost(e: { monthlyPay: number; chargesPercent: number; hoursPerMonth: number }) {
  if (!(e.hoursPerMonth > 0)) return 0;
  return round2((e.monthlyPay * (1 + e.chargesPercent / 100)) / e.hoursPerMonth);
}

/** Média ponderada pelas horas apontadas (quem trabalha mais pesa mais). */
export function weightedHourlyCost(rows: { cost: number; minutes: number }[]) {
  const min = rows.reduce((s, r) => s + r.minutes, 0);
  if (!min) return 0;
  return round2(rows.reduce((s, r) => s + r.cost * r.minutes, 0) / min);
}

export type FlowEntry = { type: "RECEBER" | "PAGAR"; dueDate: string; open: number };

/** Projeção do saldo semana a semana a partir do saldo de hoje e dos títulos em aberto (os vencidos entram na 1ª semana). */
export function cashflowWeeks(balance: number, entries: FlowEntry[], today: string, weeks = 8) {
  const start = new Date(`${today}T12:00:00Z`);
  let running = balance;
  return Array.from({ length: weeks }, (_, w) => {
    const from = new Date(start.getTime() + w * 7 * 86400000).toISOString().slice(0, 10);
    const to = new Date(start.getTime() + (w + 1) * 7 * 86400000 - 86400000).toISOString().slice(0, 10);
    const inWeek = entries.filter((e) => (w === 0 ? e.dueDate <= to : e.dueDate >= from && e.dueDate <= to));
    const inflow = round2(inWeek.filter((e) => e.type === "RECEBER").reduce((s, e) => s + e.open, 0));
    const outflow = round2(inWeek.filter((e) => e.type === "PAGAR").reduce((s, e) => s + e.open, 0));
    running = round2(running + inflow - outflow);
    return { from, to, inflow, outflow, balance: running };
  });
}

export const RECEIVE_CATEGORIES = ["Vendas", "Instalação", "Serviços", "Outras receitas"];
export const PAY_CATEGORIES = ["Insumos", "Frete", "Salários", "Aluguel", "Energia e água", "Internet e telefone", "Impostos", "Equipamentos e manutenção", "Combustível", "Marketing", "Comissões", "Serviços terceirizados", "Devoluções", "Outras despesas"];
export const PAYMENT_METHODS: Record<string, string> = { PIX: "Pix", DINHEIRO: "Dinheiro", BOLETO: "Boleto", CARTAO: "Cartão", TRANSFERENCIA: "Transferência", CHEQUE: "Cheque" };

/** Vencimento da folha de um mês (AAAA-MM): dia de pagamento do mês seguinte (limitado a 28). */
export function payrollDueDate(month: string, payDay: number) {
  const next = addMonths(`${month}-01`, 1);
  const d = Math.min(28, Math.max(1, Math.round(payDay)));
  return `${next.slice(0, 8)}${String(d).padStart(2, "0")}`;
}

/** Custo real de mão de obra a partir das horas apontadas. */
export function laborCost(rows: { minutes: number; hourly: number }[]) {
  return round2(rows.reduce((s, r) => s + (r.minutes / 60) * r.hourly, 0));
}

export function addDays(iso: string, n: number) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Comissão do parceiro sobre o valor recebido do cliente. */
export function partnerCommission(received: number, percent: number) {
  if (!(received > 0) || !(percent > 0)) return 0;
  return round2((received * Math.min(percent, 100)) / 100);
}
