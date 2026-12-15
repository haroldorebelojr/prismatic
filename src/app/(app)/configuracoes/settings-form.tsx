"use client";

import { useFormAction } from "@/components/use-form-action";
import { Field, FormError } from "@/components/ui";
import { saveSettings } from "./actions";
import { TAX_REGIME_LABEL } from "@/lib/fiscal";

type S = Record<string, unknown>;

export function SettingsForm({ s }: { s: S }) {
  const [state, action, pending] = useFormAction(saveSettings);
  const v = (k: string) => (s[k] == null ? "" : String(s[k]));
  const n = (k: string) => (s[k] == null ? "" : String(Number(s[k])).replace(".", ","));
  return (
    <form onSubmit={action} className="space-y-6">
      <div className="card grid gap-4 p-6 md:grid-cols-6">
        <h2 className="font-semibold md:col-span-6">Empresa (cabeçalho do orçamento)</h2>
        <Field label="Nome da empresa" className="md:col-span-4"><input name="companyName" defaultValue={v("companyName")} className="input" /></Field>
        <Field label="CNPJ" className="md:col-span-2"><input name="companyDocument" defaultValue={v("companyDocument")} className="input" /></Field>
        <Field label="Telefone" className="md:col-span-2"><input name="companyPhone" defaultValue={v("companyPhone")} className="input" /></Field>
        <Field label="E-mail" className="md:col-span-2"><input name="companyEmail" defaultValue={v("companyEmail")} className="input" /></Field>
        <Field label="Chave PIX" className="md:col-span-2" hint="Vai nas mensagens de cobrança"><input name="companyPixKey" defaultValue={v("companyPixKey")} className="input" /></Field>
        <Field label="Endereço" className="md:col-span-4"><input name="companyAddress" defaultValue={v("companyAddress")} className="input" /></Field>
        <Field label="CEP" className="md:col-span-2"><input name="companyZip" defaultValue={v("companyZip")} className="input" /></Field>
        <Field label="Regime tributário" className="md:col-span-2">
          <select name="taxRegime" defaultValue={v("taxRegime") || "SIMPLES"} className="input">{Object.entries(TAX_REGIME_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        </Field>
        <Field label="Inscrição estadual" className="md:col-span-2"><input name="companyStateRegistration" defaultValue={v("companyStateRegistration")} className="input" /></Field>
        <Field label="Inscrição municipal" className="md:col-span-2"><input name="companyMunicipalRegistration" defaultValue={v("companyMunicipalRegistration")} className="input" /></Field>
        <p className="text-xs text-slate-500 md:col-span-6">O endereço também é o ponto de partida da rota do dia em Entregas. Regime e inscrições serão usados na emissão de nota fiscal.</p>
      </div>
      <div className="card grid gap-4 p-6 md:grid-cols-3">
        <h2 className="font-semibold md:col-span-3">Custos e formação de preço</h2>
        <Field label="Custo da hora de máquina (R$)" hint="Laser: energia, manutenção, tubo, depreciação"><input name="machineHourCost" inputMode="decimal" defaultValue={n("machineHourCost")} className="input" /></Field>
        <Field label="Custo da hora de mão de obra (R$)" hint="Salários + encargos ÷ horas produtivas"><input name="laborHourCost" inputMode="decimal" defaultValue={n("laborHourCost")} className="input" /></Field>
        <Field label="Perda de material (%)" hint="Sobras de chapa, erros de corte"><input name="wastePercent" inputMode="decimal" defaultValue={n("wastePercent")} className="input" /></Field>
        <Field label="Margem de lucro padrão (%)"><input name="marginPercent" inputMode="decimal" defaultValue={n("marginPercent")} className="input" /></Field>
        <Field label="Impostos sobre a venda (%)" hint="Ex.: Simples Nacional"><input name="taxPercent" inputMode="decimal" defaultValue={n("taxPercent")} className="input" /></Field>
        <Field label="Comissão de venda (%)"><input name="commissionPercent" inputMode="decimal" defaultValue={n("commissionPercent")} className="input" /></Field>
        <Field label="Desconto máximo do operador (%)" hint="Quanto um operador de orçamento pode dar de desconto sem um gestor"><input name="operatorMaxDiscountPercent" inputMode="decimal" defaultValue={n("operatorMaxDiscountPercent")} className="input" /></Field>
        <p className="text-sm text-slate-500 md:col-span-3">
          Preço = custo ÷ (1 − (margem + impostos + comissão) ÷ 100). Assim a margem é sobre o preço de venda, já descontados impostos e comissão.
        </p>
      </div>
      <div className="card grid gap-4 p-6 md:grid-cols-6">
        <h2 className="font-semibold md:col-span-6">Orçamentos</h2>
        <Field label="Validade (dias)" className="md:col-span-2"><input name="quoteValidityDays" inputMode="numeric" defaultValue={v("quoteValidityDays")} className="input" /></Field>
        <Field label="Entrada na aprovação (%)" className="md:col-span-2" hint="Vira uma conta a receber na data da aprovação; o resto vence na entrega. 0 = tudo na entrega, 100 = tudo na aprovação."><input name="downPaymentPercent" inputMode="decimal" defaultValue={v("downPaymentPercent") || "50"} className="input" /></Field>
        <Field label="Condições comerciais (rodapé do orçamento)" className="md:col-span-6"><textarea name="quoteTerms" rows={4} defaultValue={v("quoteTerms")} className="input" /></Field>
      </div>
      <div className="card grid gap-4 p-6 md:grid-cols-6">
        <h2 className="font-semibold md:col-span-6">E-mail do orçamento</h2>
        <p className="text-sm text-slate-600 md:col-span-6">
          Rascunho usado no botão “Enviar por e-mail”. Você ainda pode mudar o texto antes de cada envio. Campos trocados automaticamente:{" "}
          <code>{"{cliente} {numero} {titulo} {total} {validade} {prazo} {link} {empresa}"}</code>. O <code>{"{link}"}</code> abre o orçamento online, onde o cliente pode aprovar.
        </p>
        <Field label="Assunto" className="md:col-span-6"><input name="quoteEmailSubject" defaultValue={v("quoteEmailSubject")} className="input" /></Field>
        <Field label="Mensagem" className="md:col-span-6"><textarea name="quoteEmailBody" rows={9} defaultValue={v("quoteEmailBody")} className="input font-mono text-sm" /></Field>
      </div>
      <div className="card grid gap-4 p-6 md:grid-cols-6">
        <h2 className="font-semibold md:col-span-6">Estoque e compras</h2>
        <Field label="Ao receber uma compra, o custo do insumo..." className="md:col-span-3">
          <select name="costUpdateMode" defaultValue={v("costUpdateMode") || "MEDIO"} className="input">
            <option value="MEDIO">vira a média ponderada (estoque antigo + compra)</option>
            <option value="ULTIMO">vira o preço da última compra</option>
            <option value="NAO">não muda (atualizo à mão)</option>
          </select>
        </Field>
        <p className="text-sm text-slate-500 md:col-span-3">Esse custo é o que os orçamentos novos usam. A média suaviza variações; o último preço acompanha o mercado mais rápido.</p>
      </div>
      <div className="flex items-center gap-3">
        <button className="btn-primary" disabled={pending}>{pending ? "Salvando..." : "Salvar configurações"}</button>
        {state?.ok && <span className="text-sm text-emerald-700">Configurações salvas.</span>}
        <FormError message={state?.error} />
      </div>
    </form>
  );
}
