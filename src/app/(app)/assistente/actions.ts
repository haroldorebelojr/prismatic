"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { requireRole } from "@/lib/auth";
import { todayISO } from "@/lib/format";
import { READ_TOOLS } from "@/lib/ai/data-tools";
import { assistantSystem } from "@/lib/ai/prompts";
import { aiConfigured, runAgent, type AgentMessage } from "@/lib/ai/run";

export async function sendMessage(_prev: { error?: string } | undefined, f: FormData) {
  const user = await requireRole("ADMIN");
  const text = String(f.get("text") ?? "").trim();
  let id = Number(f.get("conversationId") || 0);
  if (!text) return { error: "Escreva a pergunta." };
  if (!aiConfigured()) return { error: "A IA ainda não está ligada. Veja Configurações → Agentes de IA." };
  let history: AgentMessage[] = [];
  if (id) {
    const [c] = await db.select().from(schema.aiConversations).where(and(eq(schema.aiConversations.id, id), eq(schema.aiConversations.userId, user.id)));
    if (!c) return { error: "Conversa não encontrada." };
    history = c.messages as AgentMessage[];
  } else {
    [{ id }] = await db.insert(schema.aiConversations).values({ userId: user.id, title: text.slice(0, 120) }).returning({ id: schema.aiConversations.id });
  }
  const r = await runAgent({
    agent: "ASSISTENTE",
    system: assistantSystem(todayISO()),
    messages: [...history, { role: "user", content: text }],
    tools: READ_TOOLS,
    effort: "medium",
    input: text,
    userId: user.id,
    conversationId: id,
  });
  const messages: AgentMessage[] = r.status === "OK" ? r.messages : [...history, { role: "user", content: text }, { role: "assistant", content: r.text }];
  await db.update(schema.aiConversations).set({ messages, updatedAt: new Date() }).where(eq(schema.aiConversations.id, id));
  revalidatePath("/assistente", "layout");
  if (!Number(f.get("conversationId") || 0)) redirect(`/assistente?c=${id}`);
  return {};
}

export async function deleteConversation(f: FormData) {
  const user = await requireRole("ADMIN");
  await db.delete(schema.aiConversations).where(and(eq(schema.aiConversations.id, Number(f.get("id"))), eq(schema.aiConversations.userId, user.id)));
  revalidatePath("/assistente");
  redirect("/assistente");
}
