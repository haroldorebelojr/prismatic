import { eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { mergeInstallConfig, mergeLetterConfig, type LetterConfig } from "./calc-config";

/** Insumos do catálogo inicial usados quando a configuração ainda não escolheu um. */
const DEFAULT_SKUS: Record<keyof LetterConfig["materials"], string> = {
  front: "ACR-BL-3",
  back: "ACM-BR-3",
  side: "FITA-AL-LAT",
  led: "MOD-LED-3",
  cable: "CABO-2X05",
  glue: "COLA-PU",
  paint: "TINTA-PU",
  petg: "PETG-BR",
};
const DEFAULT_SUPPLIES = [
  { sku: "FONTE-12-2", watts: 24 },
  { sku: "FONTE-12-5", watts: 60 },
  { sku: "FONTE-12-10", watts: 120 },
  { sku: "FONTE-12-20", watts: 240 },
  { sku: "FONTE-12-30", watts: 360 },
];

export async function getCalcConfigs() {
  const [s] = await db.select().from(schema.settings).where(eq(schema.settings.id, 1));
  const letter = mergeLetterConfig(s?.letterConfig);
  const install = mergeInstallConfig(s?.installConfig);

  const active = await db.select({ id: schema.materials.id, sku: schema.materials.sku }).from(schema.materials).where(eq(schema.materials.active, true));
  const activeIds = new Set(active.map((m) => m.id));
  const idBySku = new Map(active.filter((m) => m.sku).map((m) => [m.sku!, m.id]));

  for (const key of Object.keys(DEFAULT_SKUS) as (keyof typeof DEFAULT_SKUS)[]) {
    const id = letter.materials[key];
    if (!id || !activeIds.has(id)) letter.materials[key] = idBySku.get(DEFAULT_SKUS[key]) ?? null;
  }
  if (!letter.powerSupplies.length) {
    letter.powerSupplies = DEFAULT_SUPPLIES.flatMap((p) => {
      const id = idBySku.get(p.sku);
      return id ? [{ materialId: id, watts: p.watts }] : [];
    });
  }
  return { letter, install };
}

export async function materialsInfo(ids: number[]) {
  if (!ids.length) return [];
  return db.select().from(schema.materials).where(inArray(schema.materials.id, ids));
}
