"use client";

import { Field, FormError } from "@/components/ui";
import { useFormAction } from "@/components/use-form-action";
import { SITE_CONFIG_LABELS, type SiteConfig } from "@/lib/site";
import { saveSiteConfig } from "../actions";

const LONG: (keyof SiteConfig)[] = ["subheadline", "about"];
const HINTS: Partial<Record<keyof SiteConfig, string>> = {
  headline: "A última palavra sai em itálico com as cores do espectro.",
  whatsapp: "Vazio = usa o telefone da empresa. É o botão verde que fica no canto do site.",
  leadNotifyEmail: "Vazio = e-mail da empresa. Só funciona com o e-mail (SMTP) configurado no servidor.",
};

export function SiteConfigForm({ cfg }: { cfg: SiteConfig }) {
  const [state, onSubmit, pending] = useFormAction(saveSiteConfig);
  return (
    <form onSubmit={onSubmit} className="card space-y-4 p-5">
      <FormError message={state?.error} />
      {state?.ok && <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-700">Salvo. O site já mostra os textos novos.</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        {(Object.keys(SITE_CONFIG_LABELS) as (keyof SiteConfig)[]).map((k) => (
          <Field key={k} label={SITE_CONFIG_LABELS[k]} hint={HINTS[k]} className={LONG.includes(k) || k === "headline" ? "sm:col-span-2" : ""}>
            {LONG.includes(k) ? <textarea name={k} defaultValue={cfg[k]} rows={3} className="input" /> : <input name={k} defaultValue={cfg[k]} className="input" />}
          </Field>
        ))}
      </div>
      <button className="btn-primary" disabled={pending}>{pending ? "Salvando…" : "Salvar"}</button>
    </form>
  );
}
