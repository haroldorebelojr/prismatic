"use client";

import { useFormAction } from "@/components/use-form-action";
import { Field, FormError } from "@/components/ui";
import { saveMaterial } from "./actions";

type Material = {
  id?: number; name?: string; category?: string; unit?: string; unitCost?: string; sku?: string | null;
  stockQty?: string; minStockQty?: string; active?: boolean; notes?: string | null;
};

export function MaterialForm({ material = {}, categories }: { material?: Material; categories: string[] }) {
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
      <Field label="Estoque atual" className="md:col-span-2">
        <input name="stockQty" inputMode="decimal" defaultValue={br(material.stockQty ?? "0")} className="input" />
      </Field>
      <Field label="Estoque mínimo" className="md:col-span-2">
        <input name="minStockQty" inputMode="decimal" defaultValue={br(material.minStockQty ?? "0")} className="input" />
      </Field>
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
