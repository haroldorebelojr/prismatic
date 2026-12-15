"use client";

import { useFormAction } from "@/components/use-form-action";
import { login } from "./actions";
import { FormError } from "@/components/ui";

export function LoginForm() {
  const [state, action, pending] = useFormAction(login);
  return (
    <form onSubmit={action} className="space-y-4">
      <label className="block">
        <span className="label">E-mail</span>
        <input name="email" type="email" required autoComplete="username" className="input" />
      </label>
      <label className="block">
        <span className="label">Senha</span>
        <input name="password" type="password" required autoComplete="current-password" className="input" />
      </label>
      <FormError message={state?.error} />
      <button className="btn-primary w-full" disabled={pending}>
        {pending ? "Entrando..." : "Entrar"}
      </button>
    </form>
  );
}
