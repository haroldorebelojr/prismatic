"use client";

import { useActionState } from "react";
import { draftWithAi } from "./actions";

const EXAMPLE = `Oi! Aqui é a Júlia do Café Aurora. Queria orçar a fachada: letra caixa escrito CAFÉ AURORA, uns 40 cm de altura, com luz por trás. Fica a uns 4 metros do chão, em cima da porta, parede de alvenaria. Estamos no centro de Campinas. Também quero um neon "Bem-vindo" pro balcão, uns 60 cm. Fui indicada pela cerimonialista Ana.`;

export function DraftForm({ enabled }: { enabled: boolean }) {
  const [state, action, pending] = useActionState(draftWithAi, undefined);
  return (
    <form action={action} className="card grid gap-4 p-6">
      <label className="block">
        <span className="label">Pedido do cliente</span>
        <textarea name="request" rows={10} className="input" placeholder={EXAMPLE} disabled={!enabled || pending} />
        <span className="mt-1 block text-xs text-slate-400">Cole a mensagem do WhatsApp, o e-mail ou suas anotações da visita. Quanto mais detalhe (medidas, local, altura), melhor.</span>
      </label>
      <label className="block">
        <span className="label">Desenho, planta ou foto (opcional)</span>
        <input type="file" name="files" multiple accept="image/png,image/jpeg,image/webp,image/gif,application/pdf,.dxf,.dwg,.cdr,.ai,.svg" className="block text-sm" disabled={!enabled || pending} />
        <span className="mt-1 block text-xs text-slate-400">A IA lê imagens e PDF (medidas, texto, posição). Todos os arquivos ficam anexados ao orçamento e à ordem de produção.</span>
      </label>
      <div className="flex items-center gap-3">
        <button className="btn-primary" disabled={!enabled || pending}>{pending ? "Montando o rascunho... (até 1 minuto)" : "Montar rascunho"}</button>
        {state?.error && <span className="text-sm text-red-700">{state.error}</span>}
      </div>
    </form>
  );
}
