import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { PageHeader } from "@/components/ui";
import { Markdown } from "@/components/markdown";
import { requireUser } from "@/lib/auth";
import { aiConfigured, type AgentMessage } from "@/lib/ai/run";
import { deleteConversation } from "./actions";
import { ChatForm } from "./chat-form";

export const metadata = { title: "Assistente" };

/** Só os textos da conversa (as consultas internas às ferramentas ficam escondidas). */
function visible(messages: AgentMessage[]) {
  const out: { role: "user" | "assistant"; text: string }[] = [];
  for (const m of messages) {
    if (m.role !== "user" && m.role !== "assistant") continue;
    if (!m.content) continue;
    const text = typeof m.content === "string" ? m.content : m.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n");
    if (text.trim()) out.push({ role: m.role, text });
  }
  return out;
}

export default async function AssistantPage({ searchParams }: PageProps<"/assistente">) {
  const user = await requireUser();
  const sp = await searchParams;
  const id = Number(sp.c || 0);
  const ac = schema.aiConversations;
  const list = await db.select({ id: ac.id, title: ac.title, updatedAt: ac.updatedAt }).from(ac).where(eq(ac.userId, user.id)).orderBy(desc(ac.updatedAt)).limit(30);
  const [conv] = id ? await db.select().from(ac).where(and(eq(ac.id, id), eq(ac.userId, user.id))) : [];
  const msgs = conv ? visible(conv.messages as AgentMessage[]) : [];
  return (
    <>
      <PageHeader title="Assistente" subtitle="Pergunte em português. Ele consulta os dados reais do sistema e responde com links. Só consulta: não altera nada." />
      {!aiConfigured() && (
        <div className="card mb-6 border-amber-200 bg-amber-50 p-4 text-sm">A IA ainda não está ligada. Veja como ligar em <Link href="/configuracoes/ia" className="text-indigo-700 hover:underline">Configurações → Agentes de IA</Link>.</div>
      )}
      <div className="grid gap-6 lg:grid-cols-4">
        <div className="space-y-1 lg:col-span-1">
          <Link href="/assistente" className="btn-secondary mb-2 w-full">+ Nova conversa</Link>
          {list.map((c) => (
            <Link key={c.id} href={`/assistente?c=${c.id}`} className={`block truncate rounded-md px-3 py-2 text-sm ${c.id === id ? "bg-indigo-50 text-indigo-800" : "text-slate-600 hover:bg-slate-100"}`}>{c.title}</Link>
          ))}
        </div>
        <div className="lg:col-span-3">
          <div className="card mb-4 space-y-4 p-5">
            {msgs.map((m, i) => (
              <div key={i} className={m.role === "user" ? "ml-auto max-w-[80%] rounded-lg bg-indigo-600 px-4 py-2 text-sm text-white" : "max-w-[95%]"}>
                {m.role === "user" ? m.text : <Markdown text={m.text} />}
              </div>
            ))}
            {msgs.length === 0 && <p className="text-sm text-slate-500">Comece com uma pergunta ou escolha um exemplo abaixo.</p>}
          </div>
          <ChatForm key={id} conversationId={conv?.id} empty={msgs.length === 0} />
          {conv && <form action={deleteConversation} className="mt-3 text-right"><input type="hidden" name="id" value={conv.id} /><button className="text-xs text-rose-700 hover:underline">apagar conversa</button></form>}
        </div>
      </div>
    </>
  );
}
