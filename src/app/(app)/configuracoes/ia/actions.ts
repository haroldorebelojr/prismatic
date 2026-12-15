"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema } from "@/db";
import { requireRole } from "@/lib/auth";
import { AI_MODELS, DEFAULT_AI_MODEL } from "@/lib/ai/pricing";
import { parseDecimal } from "@/lib/format";

export async function saveAiSettings(f: FormData) {
  await requireRole("ADMIN");
  const model = String(f.get("aiModel") ?? "");
  const limit = parseDecimal(f.get("aiMonthlyLimitUsd"));
  await db
    .update(schema.settings)
    .set({ aiModel: AI_MODELS[model] ? model : DEFAULT_AI_MODEL, aiMonthlyLimitUsd: String(Math.max(0, limit ?? 30)) })
    .where(eq(schema.settings.id, 1));
  revalidatePath("/configuracoes/ia");
}
