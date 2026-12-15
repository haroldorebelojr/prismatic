"use client";

import { useActionState } from "react";
import { Field, FormError } from "@/components/ui";
import { ROLE_LABEL } from "@/lib/format";
import { createUser, resetPassword, updateUser, type UserState } from "./actions";

const roleOptions = Object.entries(ROLE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>);

function Msg({ state }: { state: UserState }) {
  if (state?.ok) return <span className="text-sm text-emerald-700">{state.ok}</span>;
  return <FormError message={state?.error} />;
}

export function NewUserForm() {
  const [state, action, pending] = useActionState(createUser, undefined);
  return (
    <form action={action} className="card grid gap-4 p-6 md:grid-cols-12">
      <h2 className="font-semibold md:col-span-12">Novo usuário</h2>
      <Field label="Nome" className="md:col-span-3"><input name="name" required className="input" /></Field>
      <Field label="E-mail (login)" className="md:col-span-3"><input name="email" type="email" required className="input" /></Field>
      <Field label="Senha inicial" hint="Mínimo 8 caracteres" className="md:col-span-3"><input name="password" type="text" minLength={8} required autoComplete="new-password" className="input" /></Field>
      <Field label="Perfil" className="md:col-span-3"><select name="role" defaultValue="VENDAS" className="input">{roleOptions}</select></Field>
      <div className="flex items-center gap-3 md:col-span-12">
        <button disabled={pending} className="btn-primary">{pending ? "Criando..." : "Criar usuário"}</button>
        <Msg state={state} />
      </div>
    </form>
  );
}

export function UserRow({ user, isMe }: { user: { id: number; name: string; email: string; role: string; active: boolean }; isMe: boolean }) {
  const [state, action, pending] = useActionState(updateUser, undefined);
  const [pwState, pwAction, pwPending] = useActionState(resetPassword, undefined);
  return (
    <div className={`card space-y-3 p-4 ${user.active ? "" : "opacity-60"}`}>
      <form action={action} className="grid items-end gap-3 md:grid-cols-12">
        <input type="hidden" name="id" value={user.id} />
        <Field label="Nome" className="md:col-span-3"><input name="name" defaultValue={user.name} className="input" /></Field>
        <div className="text-sm md:col-span-3 md:pb-2">
          <div className="text-xs text-slate-500">E-mail (login)</div>
          {user.email}{isMe && <span className="ml-2 text-xs text-indigo-700">(você)</span>}
        </div>
        <Field label="Perfil" className="md:col-span-3"><select name="role" defaultValue={user.role} className="input">{roleOptions}</select></Field>
        <label className="flex items-center gap-2 pb-2 text-sm md:col-span-1"><input type="checkbox" name="active" defaultChecked={user.active} /> Ativo</label>
        <div className="flex items-center gap-2 pb-1 md:col-span-2">
          <button disabled={pending} className="btn-secondary">{pending ? "..." : "Salvar"}</button>
          <Msg state={state} />
        </div>
      </form>
      <form action={pwAction} className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-sm">
        <input type="hidden" name="id" value={user.id} />
        <span className="text-slate-500">Nova senha:</span>
        <input name="password" type="text" minLength={8} autoComplete="new-password" placeholder="mínimo 8 caracteres" className="input w-56" />
        <button disabled={pwPending} className="btn-secondary">{pwPending ? "..." : "Trocar senha"}</button>
        <Msg state={pwState} />
      </form>
    </div>
  );
}
