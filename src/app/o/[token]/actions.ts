"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { dateTimeBR, todayISO } from "@/lib/format";
import { approveQuoteTx } from "@/lib/quote-share";

/** O cliente aprova pelo link público. Só vale para orçamento em aberto e dentro da validade. */
export async function acceptQuote(_prev: { error?: string } | undefined, f: FormData) {
  const token = String(f.get("token") ?? "");
  const name = String(f.get("name") ?? "").trim().slice(0, 120);
  if (!name) return { error: "Escreva seu nome para confirmar." };
  if (f.get("agree") !== "on") return { error: "Marque que está de acordo com os valores e condições." };
  const [q] = await db.select().from(schema.quotes).where(eq(schema.quotes.publicToken, token));
  if (!q || token.length < 20) return { error: "Orçamento não encontrado." };
  if (!["RASCUNHO", "ENVIADO"].includes(q.status)) return { error: "Este orçamento não está mais aberto para aprovação." };
  if (q.validUntil && q.validUntil < todayISO()) return { error: "A validade deste orçamento terminou. Fale com a gente." };
  await db.transaction(async (tx) => {
    const note = `Aprovado pelo cliente no link em ${dateTimeBR(new Date())}, por ${name}.`;
    await tx.update(schema.quotes).set({ internalNotes: [q.internalNotes, note].filter(Boolean).join("\n\n") }).where(eq(schema.quotes.id, q.id));
    await approveQuoteTx(tx, q.id, null);
  });
  redirect(`/o/${token}?ok=1`);
}
