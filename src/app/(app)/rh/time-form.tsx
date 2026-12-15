"use client";

import { useRef, useEffect } from "react";
import { useFormAction } from "@/components/use-form-action";
import { FormError } from "@/components/ui";
import { ACTIVITY_OPTIONS } from "@/lib/format";
import { addTime } from "./actions";

export function TimeForm({ employees, productionOrderId, deliveryId, orders, defaultActivity, defaultDate, defaultEmployee }: {
  employees: { id: number; name: string }[];
  productionOrderId?: number | null;
  deliveryId?: number | null;
  orders?: { id: number; number: number; title: string | null }[];
  defaultActivity?: string;
  defaultDate: string;
  defaultEmployee?: number;
}) {
  const [state, action, pending] = useFormAction(addTime);
  const hours = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (state?.ok && hours.current) hours.current.value = "";
  }, [state]);
  return (
    <form onSubmit={action} className="grid items-end gap-2 p-4 md:grid-cols-12">
      {deliveryId && <input type="hidden" name="deliveryId" value={deliveryId} />}
      {!orders && productionOrderId && <input type="hidden" name="productionOrderId" value={productionOrderId} />}
      <label className="md:col-span-3"><span className="label">Quem</span>
        <select name="employeeId" defaultValue={defaultEmployee ?? ""} className="input"><option value="">—</option>{employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select>
      </label>
      {orders && (
        <label className="md:col-span-3"><span className="label">Ordem de produção</span>
          <select name="productionOrderId" defaultValue={productionOrderId ?? ""} className="input"><option value="">— avulso / administrativo</option>{orders.map((o) => <option key={o.id} value={o.id}>OP {o.number} · {o.title}</option>)}</select>
        </label>
      )}
      <label className="md:col-span-2"><span className="label">Data</span><input type="date" name="date" defaultValue={defaultDate} className="input" /></label>
      <label className={orders ? "md:col-span-2" : "md:col-span-3"}><span className="label">Atividade</span>
        <select name="activity" defaultValue={defaultActivity ?? ACTIVITY_OPTIONS[0]} className="input">{ACTIVITY_OPTIONS.map((a) => <option key={a}>{a}</option>)}</select>
      </label>
      <label className="md:col-span-1"><span className="label">Horas</span><input ref={hours} name="hours" inputMode="decimal" placeholder="1,5" className="input" /></label>
      <div className={orders ? "md:col-span-1" : "md:col-span-3"}><button className="btn-secondary w-full" disabled={pending}>{pending ? "..." : "Apontar"}</button></div>
      <div className="md:col-span-12"><FormError message={state?.error} /></div>
    </form>
  );
}
