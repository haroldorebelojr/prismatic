"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireRole } from "@/lib/auth";
import { formatNcm, onlyDigits } from "@/lib/fiscal";
import { parseDecimal } from "@/lib/format";

const Lines = z.array(
  z.object({
    materialId: z.number().int().positive(),
    basis: z.enum(["AREA", "LINEAR", "UNIT"]),
    factor: z.number().min(0),
  }),
);
const TYPES = schema.productType.enumValues;

export async function saveProduct(_prev: { error?: string } | undefined, f: FormData) {
  await requireRole("ADMIN");
  const name = String(f.get("name") ?? "").trim();
  const type = String(f.get("type")) as (typeof TYPES)[number];
  if (!name) return { error: "Informe o nome do produto." };
  if (!TYPES.includes(type)) return { error: "Tipo inválido." };
  let lines: z.infer<typeof Lines>;
  try {
    lines = Lines.parse(JSON.parse(String(f.get("materials") ?? "[]")));
  } catch {
    return { error: "Revise a lista de insumos." };
  }
  const n = (k: string) => String(parseDecimal(f.get(k)) ?? 0);
  const margin = parseDecimal(f.get("marginPercent"));
  const data = {
    name,
    type,
    description: String(f.get("description") ?? "").trim() || null,
    materials: lines,
    machineMinutesFixed: n("machineMinutesFixed"),
    machineMinutesPerM2: n("machineMinutesPerM2"),
    machineMinutesPerM: n("machineMinutesPerM"),
    laborMinutesFixed: n("laborMinutesFixed"),
    laborMinutesPerM2: n("laborMinutesPerM2"),
    laborMinutesPerM: n("laborMinutesPerM"),
    marginPercent: margin == null ? null : String(margin),
    ncm: formatNcm(String(f.get("ncm") ?? "")),
    cfop: onlyDigits(String(f.get("cfop") ?? "")).slice(0, 4) || null,
    serviceCode: String(f.get("serviceCode") ?? "").trim() || null,
    active: f.get("active") === "on",
  };
  const id = Number(f.get("id") || 0);
  if (id) await db.update(schema.products).set(data).where(eq(schema.products.id, id));
  else await db.insert(schema.products).values(data);
  revalidatePath("/produtos");
  redirect("/produtos");
}
