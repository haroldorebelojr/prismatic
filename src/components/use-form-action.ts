"use client";

import { startTransition, useActionState, type FormEvent } from "react";

/**
 * Igual a useActionState, mas sem limpar o formulário quando a ação devolve erro
 * (o React 19 reseta formulários enviados via <form action>).
 */
export function useFormAction<S>(action: (prev: S | undefined, f: FormData) => Promise<S>) {
  const [state, dispatch, pending] = useActionState(action, undefined);
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => dispatch(fd));
  };
  return [state, onSubmit, pending] as const;
}
