"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Field } from "@/components/ui";
import { gmailComposeUrl, mailtoUrl } from "@/lib/quote-email";
import { markQuoteSent, sendQuoteEmail } from "./actions";

type Draft = { to: string; subject: string; body: string; link: string };

export function EmailForm({ quoteId, draft, smtp }: { quoteId: number; draft: Draft; smtp: boolean }) {
  const [to, setTo] = useState(draft.to);
  const [subject, setSubject] = useState(draft.subject);
  const [body, setBody] = useState(draft.body);
  const [state, action, pending] = useActionState(sendQuoteEmail, undefined);
  const [marked, setMarked] = useState(false);

  if (state?.sent || marked)
    return (
      <div className="card p-6">
        <p className="mb-3 text-emerald-700">{state?.sent ? `E-mail enviado para ${to}.` : "Marcado como enviado."} O orçamento está como “Enviado”.</p>
        <Link href={`/orcamentos/${quoteId}`} className="btn-primary">Voltar ao orçamento</Link>
      </div>
    );

  return (
    <form action={action} className="card grid gap-4 p-6">
      <input type="hidden" name="quoteId" value={quoteId} />
      <input type="hidden" name="link" value={draft.link} />
      <Field label="Para" hint={draft.to ? "Do cadastro do cliente. Separe vários com vírgula." : "O cliente não tem e-mail no cadastro: digite aqui."}>
        <input name="to" type="text" value={to} onChange={(e) => setTo(e.target.value)} className="input" placeholder="cliente@exemplo.com" />
      </Field>
      <Field label="Assunto"><input name="subject" value={subject} onChange={(e) => setSubject(e.target.value)} className="input" /></Field>
      <Field label="Mensagem"><textarea name="body" rows={12} value={body} onChange={(e) => setBody(e.target.value)} className="input" /></Field>
      <div className="flex flex-wrap items-center gap-3">
        {smtp && <button className="btn-primary" disabled={pending}>{pending ? "Enviando..." : "Enviar e-mail"}</button>}
        <a href={gmailComposeUrl(to, subject, body)} target="_blank" rel="noreferrer" className={smtp ? "btn-secondary" : "btn-primary"}>Abrir no Gmail</a>
        <a href={mailtoUrl(to, subject, body)} className="btn-secondary">Abrir no meu e-mail</a>
        {!smtp && (
          <button type="button" className="btn-secondary" onClick={async () => { const f = new FormData(); f.set("quoteId", String(quoteId)); await markQuoteSent(f); setMarked(true); }}>
            Já enviei: marcar como enviado
          </button>
        )}
      </div>
      {state?.error && <p className="text-sm text-red-700">{state.error}</p>}
    </form>
  );
}
