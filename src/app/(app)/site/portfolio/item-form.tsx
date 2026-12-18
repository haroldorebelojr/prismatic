"use client";

import { Field, FormError } from "@/components/ui";
import { useFormAction } from "@/components/use-form-action";
import { SERVICES } from "@/lib/site";
import { savePortfolioItem } from "../actions";

type Item = {
  id: number; title: string; slug: string; category: string; summary: string | null; description: string | null; client: string | null;
  location: string | null; year: number | null; accent: string; featured: boolean; published: boolean; position: number;
};

export function PortfolioItemForm({ item }: { item?: Item }) {
  const [state, onSubmit, pending] = useFormAction(savePortfolioItem);
  return (
    <form onSubmit={onSubmit} className="card space-y-4 p-5">
      {item && <input type="hidden" name="id" value={item.id} />}
      <FormError message={state?.error} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Título" className="sm:col-span-2"><input name="title" defaultValue={item?.title} required className="input" placeholder="Ex.: Neon Bom Dia · Cafeteria" /></Field>
        <Field label="Categoria">
          <select name="category" defaultValue={item?.category ?? "NEON"} className="input">
            {SERVICES.map((s) => <option key={s.key} value={s.key}>{s.name}</option>)}
          </select>
        </Field>
        <Field label="Cor de destaque" hint="Usada no título e na capa desenhada enquanto não houver foto.">
          <input type="color" name="accent" defaultValue={item?.accent ?? "#ff3d9a"} className="input h-10 !p-1" />
        </Field>
        <Field label="Frase curta" className="sm:col-span-2" hint="Aparece embaixo do título."><input name="summary" defaultValue={item?.summary ?? ""} maxLength={300} className="input" /></Field>
        <Field label="Texto do trabalho" className="sm:col-span-2" hint="O desafio, os materiais, o resultado.">
          <textarea name="description" defaultValue={item?.description ?? ""} rows={5} className="input" />
        </Field>
        <Field label="Cliente"><input name="client" defaultValue={item?.client ?? ""} className="input" /></Field>
        <Field label="Local"><input name="location" defaultValue={item?.location ?? ""} className="input" placeholder="Campinas - SP" /></Field>
        <Field label="Ano"><input name="year" defaultValue={item?.year ?? new Date().getFullYear()} inputMode="numeric" className="input" /></Field>
        <Field label="Posição" hint="Menor aparece primeiro."><input name="position" defaultValue={item?.position ?? 0} inputMode="numeric" className="input" /></Field>
        <Field label="Endereço no site" className="sm:col-span-2" hint="Deixe vazio para gerar pelo título.">
          <input name="slug" defaultValue={item?.slug ?? ""} className="input" placeholder="neon-bom-dia" />
        </Field>
      </div>
      <div className="flex flex-wrap gap-6 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" name="published" defaultChecked={item?.published ?? true} /> Publicado no site</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="featured" defaultChecked={item?.featured ?? true} /> Destaque na página inicial</label>
      </div>
      <button className="btn-primary" disabled={pending}>{pending ? "Salvando…" : "Salvar"}</button>
    </form>
  );
}
