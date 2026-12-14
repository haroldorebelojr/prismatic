"use client";

import { useFormAction } from "@/components/use-form-action";
import { Field, FormError } from "@/components/ui";
import { LETTER_PART_LABEL, LETTER_PARTS } from "@/lib/calc-config";
import { Help } from "@/components/help";
import { saveMaterial } from "./actions";

type Material = {
  id?: number; name?: string; category?: string; unit?: string; unitCost?: string; sku?: string | null;
  stockQty?: string; minStockQty?: string; active?: boolean; notes?: string | null; letterParts?: string[]; supplierId?: number | null;
};

export function MaterialForm({ material = {}, categories, suppliers }: { material?: Material; categories: string[]; suppliers: { id: number; name: string }[] }) {
  const [state, action, pending] = useFormAction(saveMaterial);
  const br = (v?: string) => (v == null ? "" : String(Number(v)).replace(".", ","));
  return (
    <form onSubmit={action} className="card grid gap-4 p-6 md:grid-cols-6">
      {material.id && <input type="hidden" name="id" value={material.id} />}
      <Field label="Nome *" className="md:col-span-4">
        <input name="name" required defaultValue={material.name} className="input" />
      </Field>
      <Field label="Código (SKU)" className="md:col-span-2">
        <input name="sku" defaultValue={material.sku ?? ""} className="input" />
      </Field>
      <Field label="Categoria *" className="md:col-span-2">
        <input name="category" required list="categorias" defaultValue={material.category} className="input" />
        <datalist id="categorias">{categories.map((c) => <option key={c} value={c} />)}</datalist>
      </Field>
      <Field label="Unidade *" className="md:col-span-2">
        <select name="unit" defaultValue={material.unit ?? "M2"} className="input">
          <option value="M2">m² (chapas, vinil)</option>
          <option value="M">metro (neon, fita, cabo)</option>
          <option value="UN">unidade (fonte, cola)</option>
          <option value="KG">kg</option>
          <option value="L">litro</option>
        </select>
      </Field>
      <Field label="Custo por unidade (R$) *" className="md:col-span-2" hint="Chapa: divida o preço pela área. Ex.: chapa 2x1 m = 2 m².">
        <input name="unitCost" required inputMode="decimal" defaultValue={br(material.unitCost)} className="input" />
      </Field>
      {material.id ? (
        <div className="md:col-span-2">
          <span className="label">Estoque atual</span>
          <div className="flex items-center gap-2 py-2 text-sm">
            <span className="font-medium">{br(material.stockQty ?? "0")}</span>
            <a href={`/estoque/${material.id}`} className="text-indigo-700 hover:underline">movimentar no Estoque</a>
          </div>
        </div>
      ) : (
        <Field label="Estoque inicial" className="md:col-span-2" hint="Depois o saldo muda pelo Estoque, com histórico">
          <input name="stockQty" inputMode="decimal" defaultValue="0" className="input" />
        </Field>
      )}
      <Field label="Estoque mínimo" className="md:col-span-2">
        <input name="minStockQty" inputMode="decimal" defaultValue={br(material.minStockQty ?? "0")} className="input" />
      </Field>
      <Field label="Fornecedor preferido" className="md:col-span-2" hint="Usado na sugestão de compra">
        <select name="supplierId" defaultValue={material.supplierId ?? ""} className="input">
          <option value="">Nenhum</option>
          {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </Field>
      <fieldset className="md:col-span-6">
        <legend className="label">
          Usado na letra caixa em
          <Help title="Usado na letra caixa em">
            Marque as partes da letra caixa em que este insumo pode entrar. Na calculadora, cada campo (frente, fundo, lateral, LED, fonte, cabo, cola, tinta) mostra só os insumos marcados para ele. Ex.: PETG em frente, fundo e lateral; fita de alumínio só na lateral; cabo só em cabo.
          </Help>
        </legend>
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
          {LETTER_PARTS.map((p) => (
            <label key={p} className="flex items-center gap-1.5">
              <input type="checkbox" name="letterParts" value={p} defaultChecked={material.letterParts?.includes(p)} /> {LETTER_PART_LABEL[p]}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex items-center gap-2 self-end pb-2 text-sm md:col-span-2">
        <input type="checkbox" name="active" defaultChecked={material.active ?? true} /> Ativo
      </label>
      <Field label="Observações" className="md:col-span-6">
        <textarea name="notes" rows={2} defaultValue={material.notes ?? ""} className="input" />
      </Field>
      <div className="flex items-center gap-3 md:col-span-6">
        <button className="btn-primary" disabled={pending}>{pending ? "Salvando..." : "Salvar insumo"}</button>
        <FormError message={state?.error} />
      </div>
    </form>
  );
}
