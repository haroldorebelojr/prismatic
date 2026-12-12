import { areaM2, minutesFromProduct, type Basis, type ItemInput } from "./pricing";

export type ProductRow = {
  id: number;
  name: string;
  type: string;
  materials: { materialId: number; basis: Basis; factor: number }[];
  machineMinutesFixed: string;
  machineMinutesPerM2: string;
  machineMinutesPerM: string;
  laborMinutesFixed: string;
  laborMinutesPerM2: string;
  laborMinutesPerM: string;
  marginPercent: string | null;
};

export type MaterialRow = { id: number; name: string; unit: string; unitCost: string };

/** Monta a entrada de cálculo de um item a partir de um modelo de produto e das medidas. */
export function itemFromProduct(
  product: ProductRow,
  materialsById: Map<number, MaterialRow>,
  dims: { quantity: number; widthCm: number; heightCm: number; linearM: number },
  defaultMargin: number,
): ItemInput {
  const area = areaM2(dims.widthCm, dims.heightCm);
  const d = { areaM2: area, linearM: dims.linearM };
  return {
    ...dims,
    machineMinutes: minutesFromProduct(
      {
        fixed: Number(product.machineMinutesFixed),
        perM2: Number(product.machineMinutesPerM2),
        perM: Number(product.machineMinutesPerM),
      },
      d,
    ),
    laborMinutes: minutesFromProduct(
      {
        fixed: Number(product.laborMinutesFixed),
        perM2: Number(product.laborMinutesPerM2),
        perM: Number(product.laborMinutesPerM),
      },
      d,
    ),
    extraCost: 0,
    marginPercent: product.marginPercent != null ? Number(product.marginPercent) : defaultMargin,
    materials: product.materials.flatMap((l) => {
      const m = materialsById.get(l.materialId);
      if (!m) return [];
      return [
        {
          materialId: m.id,
          name: m.name,
          unit: m.unit,
          unitCost: Number(m.unitCost),
          basis: l.basis,
          factor: l.factor,
        },
      ];
    }),
  };
}
