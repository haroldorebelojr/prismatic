"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { dailySummary } from "@/lib/ai/ops-agents";
import { aiConfigured } from "@/lib/ai/run";

export async function runDailySummary(_prev: { error?: string } | undefined) {
  const user = await requireRole("ADMIN");
  if (!aiConfigured()) return { error: "A IA ainda não está ligada." };
  const r = await dailySummary(user.id);
  revalidatePath("/painel");
  return r.status === "OK" ? {} : { error: r.text };
}
