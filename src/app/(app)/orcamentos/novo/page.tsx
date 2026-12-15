import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { seesCosts } from "@/lib/permissions";
import { isoDatePlusDays } from "@/lib/format";
import { getSettings } from "../../produtos/queries";
import { loadEditorData } from "../editor-data";
import { QuoteEditor } from "../quote-editor";

export const metadata = { title: "Novo orçamento" };

export default async function NewQuotePage({ searchParams }: PageProps<"/orcamentos/novo">) {
  const { cliente } = await searchParams;
  const user = await requireUser();
  const [data, s] = await Promise.all([loadEditorData(!seesCosts(user.role)), getSettings()]);
  const valid = isoDatePlusDays(s.quoteValidityDays);
  return (
    <>
      <PageHeader title="Novo orçamento" subtitle="Escolha um produto em cada item: o sistema calcula insumos, tempo e preço." />
      <QuoteEditor
        {...data}
        limited={!seesCosts(user.role)}
        maxDiscountPercent={seesCosts(user.role) ? null : Number(s.operatorMaxDiscountPercent)}
        initial={{
          customerId: Number(cliente) || 0,
          title: "",
          validUntil: valid,
          deliveryDays: 10,
          notes: "",
          discount: 0,
          partnerId: null,
          partnerCommissionPercent: 0,
          internalNotes: "",
          items: [
            {
              key: "i0", productId: null, type: "OUTRO", description: "", quantity: 1, widthCm: 0, heightCm: 0, linearM: 0,
              machineMinutes: 0, laborMinutes: 0, extraCost: 0, marginPercent: data.settings.marginPercent, materials: [], autoTimes: true, open: false,
              calc: null, passThroughCost: 0, passThroughMarginPercent: 0,
            },
          ],
        }}
      />
    </>
  );
}
