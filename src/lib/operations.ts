/** Regras puras da etapa 2 (estoque, compras, produção), sem banco: fáceis de testar. */
import type { QuoteItemMaterialSnapshot } from "../db/schema";
import { FABRICATION_LABEL, LIGHTING_LABEL } from "./calc-config";
import type { ItemCalc } from "./item-calc";
import { number } from "./format";

const r4 = (n: number) => Math.round(n * 10000) / 10000;

/** Custo médio ponderado depois de uma entrada. Saldo negativo ou zero: vale o preço da entrada. */
export function weightedAverageCost(stockQty: number, stockCost: number, inQty: number, inCost: number) {
  if (inQty <= 0) return stockCost;
  if (stockQty <= 0) return inCost;
  return Math.round(((stockQty * stockCost + inQty * inCost) / (stockQty + inQty)) * 100) / 100;
}

export type CostMode = "MEDIO" | "ULTIMO" | "NAO";
export function newCostAfterPurchase(mode: CostMode, stockQty: number, stockCost: number, inQty: number, inCost: number) {
  if (mode === "NAO") return stockCost;
  if (mode === "ULTIMO") return inCost;
  return weightedAverageCost(stockQty, stockCost, inQty, inCost);
}

/** Insumos para a quantidade toda de um item, a partir do retrato do orçamento. */
export function requirementsFor(snapshot: QuoteItemMaterialSnapshot[], quantity: number) {
  const map = new Map<number, { materialId: number; name: string; unit: string; quantity: number }>();
  for (const m of snapshot) {
    const q = Number(m.consumption) * quantity;
    if (!(q > 0)) continue;
    const cur = map.get(m.materialId);
    if (cur) cur.quantity = r4(cur.quantity + q);
    else map.set(m.materialId, { materialId: m.materialId, name: m.name, unit: m.unit, quantity: r4(q) });
  }
  return [...map.values()];
}

/** Soma os insumos de vários itens. */
export function sumRequirements(lists: { materialId: number; name: string; unit: string; quantity: number }[][]) {
  return requirementsFor(
    lists.flat().map((r) => ({ materialId: r.materialId, name: r.name, unit: r.unit, consumption: r.quantity, basis: "UNIT", factor: 1, unitCost: 0, cost: 0 })),
    1,
  );
}

/** O que a oficina precisa saber de cada item. */
export function specsFor(item: { widthCm: number; heightCm: number; linearM: number; calc: ItemCalc | null }) {
  const specs: { label: string; value: string }[] = [];
  const c = item.calc;
  if (c?.kind === "LETRA_CAIXA") {
    const i = c.input;
    if (i.text.trim()) specs.push({ label: "Texto", value: i.text.trim() });
    specs.push(
      { label: "Altura", value: `${number(i.heightCm)} cm` },
      { label: "Profundidade", value: `${number(i.depthCm)} cm` },
      { label: "Iluminação", value: LIGHTING_LABEL[i.lighting] },
      { label: "Fabricação", value: FABRICATION_LABEL[i.fabrication ?? "LASER"] },
    );
    if (i.paintSide) specs.push({ label: "Lateral", value: "pintada" });
  } else if (c?.kind === "INSTALACAO") {
    const i = c.input;
    specs.push(
      { label: "Altura", value: `${number(i.heightM)} m` },
      { label: "Distância", value: `${number(i.distanceKm)} km` },
      { label: "Peças", value: number(i.pieces) },
      { label: "Equipe", value: `${number(i.team)} pessoa(s)` },
    );
  } else if (c?.kind === "LOCACAO") {
    const i = c.input;
    if (i.equipment.trim()) specs.push({ label: "Equipamento", value: i.equipment.trim() });
    specs.push({ label: "Diárias", value: number(i.days) });
    if (i.deposit > 0) specs.push({ label: "Caução", value: `R$ ${number(i.deposit)}` });
  } else if (c?.kind === "TERCEIRIZADO") {
    specs.push({ label: "Execução", value: "terceirizada" });
  } else if (c?.kind === "CORTE_TERCEIROS") {
    const i = c.input;
    specs.push({ label: "Corte", value: `${number(i.cutMeters)} m` }, { label: "Material", value: i.ownMaterialId ? `nosso, ${number(i.widthCm)} × ${number(i.heightCm)} cm` : "do cliente" });
  } else {
    if (item.widthCm > 0 && item.heightCm > 0) specs.push({ label: "Medidas", value: `${number(item.widthCm)} × ${number(item.heightCm)} cm` });
    if (item.linearM > 0) specs.push({ label: "Metros lineares", value: `${number(item.linearM)} m` });
  }
  return specs;
}

/** Soma N dias úteis (seg a sex) a uma data AAAA-MM-DD. */
export function addBusinessDays(from: Date, days: number) {
  const d = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate(), 12));
  let left = Math.max(0, Math.round(days));
  while (left > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    const wd = d.getUTCDay();
    if (wd !== 0 && wd !== 6) left--;
  }
  return d.toISOString().slice(0, 10);
}

export type StockRow = {
  id: number;
  stock: number;
  min: number;
  /** pedido por ordens de produção que ainda não deram baixa */
  reserved: number;
  /** em pedidos de compra enviados e não recebidos */
  onOrder: number;
};

/**
 * Quanto comprar: cobrir as ordens abertas e voltar ao mínimo, descontando o que já está a caminho.
 * Disponível = estoque − reservado. Falta = mínimo − (disponível + a caminho).
 */
export function suggestedPurchase(r: StockRow) {
  const available = r.stock - r.reserved;
  const projected = available + r.onOrder;
  const need = Math.max(0, r.min - projected, -projected);
  return r4(need);
}

export const STOCK_STATUS = (r: StockRow) => {
  const available = r.stock - r.reserved;
  if (available < 0) return "FALTA" as const;
  if (r.min > 0 && available < r.min) return "BAIXO" as const;
  return "OK" as const;
};
