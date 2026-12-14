"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";

const n = z.number().finite().min(0);
const id = z.number().int().positive().nullable();

const LetterConfig = z.object({
  fonts: z.array(z.object({ name: z.string().trim().min(1), widthFactor: n, perimeterFactor: n, fillFactor: n.max(1) })).min(1, "Cadastre ao menos uma fonte."),
  sheetYield: n.max(1),
  ledModulesPerM2: z.object({ FRONTAL: n, BACKLIGHT: n, FRONTAL_LATERAL: n, SEM_LUZ: n }),
  ledWattsPerModule: n,
  powerMargin: n,
  cutMinutesPerM: n,
  assemblyMinutesPerM: n,
  ledMinutesPerLetter: n,
  paintMinutesPerM2: n,
  testMinutesPerJob: n,
  paintLitersPerM2: n,
  glueLitersPerM2: n,
  cableMetersPerLetter: n,
  refPricePerCmMin: n,
  refPricePerCmMax: n,
  materials: z.object({ front: id, back: id, side: id, led: id, cable: id, glue: id, paint: id, petg: id }),
  powerSupplies: z.array(z.object({ materialId: id, watts: n })),
  print: z.object({ density: n, wallMm: n, gramsPerHour: n, printerHourCost: n, wastePercent: n, assemblyMinutesPerM: n }),
  categories: z.object({ face: z.array(z.string().trim().min(1)), side: z.array(z.string().trim().min(1)) }),
});

const InstallConfig = z.object({
  costPerKm: n,
  avgSpeedKmh: n,
  heightBands: z.array(z.object({ label: z.string().trim().min(1), upToM: n, multiplier: n })).min(1),
  riskMultipliers: z.object({ BAIXO: n, MEDIO: n, ALTO: n, CRITICO: n }),
  scheduleMultipliers: z.object({ COMERCIAL: n, NOTURNO: n, DOMINGO: n }),
  positions: z.array(z.object({ name: z.string().trim().min(1), minutesPerPiece: n, minutesPerM2: n })).min(1),
  surfaces: z.array(z.object({ name: z.string().trim().min(1), multiplier: n })).min(1),
  equipment: z.array(z.object({ name: z.string().trim().min(1), dailyRate: n, freight: n })).min(1),
  epiPercent: n,
  fixingCostPerPiece: n,
  electricalCostPerM: n,
  electricalMinutesPerM: n,
  passThroughMarginPercent: n.max(80),
});

async function guard() {
  const user = await requireUser();
  if (user.role !== "ADMIN") return "Somente administradores podem alterar as configurações.";
  return null;
}

export async function saveLetterConfig(value: unknown): Promise<{ ok?: boolean; error?: string }> {
  const err = await guard();
  if (err) return { error: err };
  const parsed = LetterConfig.safeParse(value);
  if (!parsed.success) return { error: `Revise os campos: ${parsed.error.issues[0]?.message}` };
  await db.update(schema.settings).set({ letterConfig: parsed.data, updatedAt: new Date() }).where(eq(schema.settings.id, 1));
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function saveInstallConfig(value: unknown): Promise<{ ok?: boolean; error?: string }> {
  const err = await guard();
  if (err) return { error: err };
  const parsed = InstallConfig.safeParse(value);
  if (!parsed.success) return { error: `Revise os campos: ${parsed.error.issues[0]?.message}` };
  await db.update(schema.settings).set({ installConfig: parsed.data, updatedAt: new Date() }).where(eq(schema.settings.id, 1));
  revalidatePath("/", "layout");
  return { ok: true };
}
