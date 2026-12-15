import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { canSeeQuote, seesCosts } from "@/lib/permissions";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { PageHeader } from "@/components/ui";
import { loadEditorData } from "../../editor-data";
import { QuoteEditor } from "../../quote-editor";
import { getSettings } from "../../../produtos/queries";

export const metadata = { title: "Editar orçamento" };

export default async function EditQuotePage({ params }: PageProps<"/orcamentos/[id]/editar">) {
  const { id } = await params;
  const [q] = await db.select().from(schema.quotes).where(eq(schema.quotes.id, Number(id)));
  const user = await requireUser();
  if (!q || !canSeeQuote(user, q)) notFound();
  if (user.role === "VENDAS" && ["APROVADO", "CANCELADO"].includes(q.status)) redirect(`/orcamentos/${q.id}`);
  const limited = !seesCosts(user.role);
  /** valor que o operador não pode receber */
  const hide = (v: unknown) => (limited ? 0 : Number(v));
  const [items, data] = await Promise.all([
    db.select().from(schema.quoteItems).where(eq(schema.quoteItems.quoteId, q.id)).orderBy(asc(schema.quoteItems.position)),
    loadEditorData(limited),
  ]);
  const s = await getSettings();
  return (
    <>
      <PageHeader title={`Editar orçamento nº ${q.number}`} subtitle="Ao salvar, os preços são recalculados com os custos atuais dos insumos." />
      <QuoteEditor
        {...data}
        limited={limited}
        maxDiscountPercent={!limited ? null : Number(s.operatorMaxDiscountPercent)}
        initial={{
          id: q.id,
          customerId: q.customerId,
          title: q.title ?? "",
          validUntil: q.validUntil ?? "",
          deliveryDays: q.deliveryDays ?? "",
          notes: q.notes ?? "",
          discount: Number(q.discount),
          partnerId: q.partnerId,
          partnerCommissionPercent: hide(q.partnerCommissionPercent),
          internalNotes: q.internalNotes ?? "",
          items: items.map((it) => ({
            key: `db${it.id}`,
            sourceItemId: it.id,
            productId: it.productId,
            type: it.type,
            description: it.description,
            quantity: Number(it.quantity),
            widthCm: Number(it.widthCm),
            heightCm: Number(it.heightCm),
            linearM: Number(it.linearM),
            machineMinutes: hide(it.machineMinutes),
            laborMinutes: hide(it.laborMinutes),
            extraCost: hide(it.extraCost),
            marginPercent: hide(it.marginPercent),
            materials: limited ? [] : it.materials.map((m) => ({ materialId: m.materialId, basis: m.basis, factor: m.factor })),
            autoTimes: false,
            open: false,
            calc: it.calc ?? null,
            passThroughCost: hide(it.passThroughCost),
            passThroughMarginPercent: hide(it.passThroughMarginPercent),
            autoDesc: false,
          })),
        }}
      />
    </>
  );
}
