"use client";

import { useEffect, useRef } from "react";
import { useFormAction } from "@/components/use-form-action";
import { FormError } from "@/components/ui";
import { sendMessage } from "./actions";

const EXAMPLES = ["O que vence esta semana?", "Quais ordens estão atrasadas?", "Quanto tenho de acrílico 3 mm?", "Quem está devendo e há quanto tempo?", "Qual a agenda de instalações de amanhã?"];

export function ChatForm({ conversationId, empty }: { conversationId?: number; empty: boolean }) {
  const [state, action, pending] = useFormAction(sendMessage);
  const ref = useRef<HTMLTextAreaElement>(null);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!pending && !state?.error && ref.current) ref.current.value = "";
  }, [pending, state]);
  return (
    <div>
      {empty && (
        <div className="mb-3 flex flex-wrap gap-2">
          {EXAMPLES.map((e) => (
            <button key={e} type="button" className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-600 hover:border-indigo-300" onClick={() => { if (ref.current) { ref.current.value = e; form.current?.requestSubmit(); } }}>{e}</button>
          ))}
        </div>
      )}
      <form ref={form} onSubmit={action} className="flex items-end gap-2">
        {conversationId && <input type="hidden" name="conversationId" value={conversationId} />}
        <textarea
          ref={ref}
          name="text"
          rows={2}
          placeholder="Pergunte sobre estoque, produção, financeiro, agenda..."
          className="input flex-1"
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); form.current?.requestSubmit(); } }}
        />
        <button className="btn-primary" disabled={pending}>{pending ? "Pensando..." : "Perguntar"}</button>
      </form>
      {pending && <p className="mt-2 text-xs text-slate-500">Consultando os dados do sistema...</p>}
      <FormError message={state?.error} />
    </div>
  );
}
