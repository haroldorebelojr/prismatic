"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { runCancel, type CancelChoice } from "@/lib/quote-cancel";

export async function confirmCancel(f: FormData) {
  const user = await requireRole("ADMIN");
  const id = Number(f.get("id"));
  const status = String(f.get("status")) as CancelChoice["status"];
  if (!["CANCELADO", "RECUSADO", "RASCUNHO", "ENVIADO"].includes(status)) return;
  const paid = f.get("paid") === "DEVOLVER" ? "DEVOLVER" : "MANTER";
  await runCancel(id, user.id, { status, paid, reason: String(f.get("reason") ?? "").slice(0, 500) });
  for (const p of ["/orcamentos", `/orcamentos/${id}`, "/producao", "/financeiro", "/estoque", "/"]) revalidatePath(p);
  redirect(`/orcamentos/${id}`);
}
