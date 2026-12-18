import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { Badge, PageHeader } from "@/components/ui";
import { dateBR } from "@/lib/format";
import { isServiceKey, LEAD_STATUS, LEAD_STATUS_COLOR, LEAD_STATUS_LABEL, SERVICE_BY_KEY, whatsappLink, type LeadStatus } from "@/lib/site";
import { getSite } from "@/lib/site-server";
import { convertLead, deleteLead, saveLeadNotes, setLeadStatus } from "../../actions";

export const metadata = { title: "Pedido do site" };

const kb = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1).replace(".", ",")} MB` : `${Math.ceil(n / 1024)} KB`);

export default async function LeadPage({ params }: PageProps<"/site/pedidos/[id]">) {
  const id = Number((await params).id);
  const [lead] = await db.select().from(schema.siteLeads).where(eq(schema.siteLeads.id, id));
  if (!lead) notFound();
  const files = await db.select().from(schema.siteLeadFiles).where(eq(schema.siteLeadFiles.leadId, id));
  const [customer] = lead.customerId ? await db.select({ id: schema.customers.id, name: schema.customers.name }).from(schema.customers).where(eq(schema.customers.id, lead.customerId)) : [];
  const [quote] = lead.quoteId ? await db.select({ id: schema.quotes.id, number: schema.quotes.number }).from(schema.quotes).where(eq(schema.quotes.id, lead.quoteId)) : [];
  const site = await getSite();
  const service = isServiceKey(lead.service) ? SERVICE_BY_KEY[lead.service].name : lead.service;
  const first = lead.name.split(/\s+/)[0];
  const wa = lead.phone ? whatsappLink(lead.phone, `Olá, ${first}! Aqui é da ${site.company}. Recebemos seu pedido de ${service.toLowerCase()} pelo site.`) : "";
  const origin = lead.source === "neon" ? "Simulador de neon" : lead.source?.startsWith("portfolio:") ? `Portfólio (${lead.source.slice(10)})` : "Formulário do site";

  return (
    <>
      <PageHeader
        title={`${lead.name}${lead.company ? ` · ${lead.company}` : ""}`}
        subtitle={<>Pedido #{lead.id} · {service} · {dateBR(lead.createdAt)} · {origin}</>}
        actions={
          <>
            {wa && <a href={wa} target="_blank" rel="noopener" className="btn-secondary">Responder no WhatsApp</a>}
            {lead.email && <a href={`mailto:${lead.email}?subject=${encodeURIComponent(`Seu pedido de ${service.toLowerCase()} · ${site.company}`)}`} className="btn-secondary">E-mail</a>}
            {quote ? (
              <Link href={`/orcamentos/${quote.id}`} className="btn-primary">Abrir orçamento #{quote.number}</Link>
            ) : (
              <form action={convertLead}>
                <input type="hidden" name="id" value={lead.id} />
                <button className="btn-primary">Criar cliente e orçamento</button>
              </form>
            )}
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="card p-5">
            <h2 className="mb-3 text-sm font-semibold text-slate-700">O que a pessoa pediu</h2>
            <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {lead.details.map((d) => (
                <div key={d.label}>
                  <dt className="text-xs text-slate-500">{d.label}</dt>
                  <dd className="font-medium">{d.value}</dd>
                </div>
              ))}
              {lead.deadline && <div><dt className="text-xs text-slate-500">Prazo</dt><dd className="font-medium">{lead.deadline}</dd></div>}
              {lead.budget && <div><dt className="text-xs text-slate-500">Quanto pensa investir</dt><dd className="font-medium">{lead.budget}</dd></div>}
              {lead.city && <div><dt className="text-xs text-slate-500">Cidade</dt><dd className="font-medium">{lead.city}</dd></div>}
            </dl>
            {lead.description && <p className="mt-4 rounded-md bg-slate-50 p-3 text-sm whitespace-pre-line text-slate-700">{lead.description}</p>}
          </div>

          <div className="card p-5">
            <h2 className="mb-3 text-sm font-semibold text-slate-700">Arquivos enviados</h2>
            {files.length === 0 ? (
              <p className="text-sm text-slate-500">Nenhum arquivo.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-3">
                {files.map((f) => (
                  <a key={f.id} href={`/api/site/anexos/${f.id}`} target="_blank" className="group block overflow-hidden rounded-lg border border-slate-200 hover:border-indigo-400">
                    {/^image\/(png|jpe?g|gif|webp)$/.test(f.mime) ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={`/api/site/anexos/${f.id}`} alt={f.fileName} className="h-32 w-full object-cover" />
                    ) : (
                      <div className="flex h-32 items-center justify-center bg-slate-50 text-xs font-semibold text-slate-400 uppercase">{f.fileName.split(".").pop()}</div>
                    )}
                    <div className="truncate px-2 py-1.5 text-xs text-slate-600">{f.fileName} · {kb(f.size)}</div>
                  </a>
                ))}
              </div>
            )}
            {files.length > 0 && !quote && <p className="mt-3 text-xs text-slate-500">Ao criar o orçamento, os arquivos vão junto como anexos.</p>}
          </div>
        </div>

        <div className="space-y-6">
          <div className="card space-y-3 p-5 text-sm">
            <h2 className="text-sm font-semibold text-slate-700">Contato</h2>
            <div>{lead.phone || "sem telefone"}</div>
            <div>{lead.email || "sem e-mail"}</div>
            {customer && <div>Cliente: <Link href={`/clientes/${customer.id}`} className="text-indigo-700 hover:underline">{customer.name}</Link></div>}
          </div>
          <div className="card p-5">
            <h2 className="mb-3 text-sm font-semibold text-slate-700">Status</h2>
            <div className="mb-3"><Badge label={LEAD_STATUS_LABEL[lead.status as LeadStatus] ?? lead.status} color={LEAD_STATUS_COLOR[lead.status as LeadStatus]} /></div>
            <div className="flex flex-wrap gap-2">
              {LEAD_STATUS.filter((s) => s !== lead.status).map((s) => (
                <form key={s} action={setLeadStatus}>
                  <input type="hidden" name="id" value={lead.id} />
                  <input type="hidden" name="status" value={s} />
                  <button className="btn-secondary !px-3 !py-1 text-xs">{LEAD_STATUS_LABEL[s]}</button>
                </form>
              ))}
            </div>
          </div>
          <form action={saveLeadNotes} className="card space-y-2 p-5">
            <input type="hidden" name="id" value={lead.id} />
            <label className="label" htmlFor="notes">Anotações internas</label>
            <textarea id="notes" name="internalNotes" rows={4} defaultValue={lead.internalNotes ?? ""} className="input" />
            <button className="btn-secondary">Salvar anotação</button>
          </form>
          <form action={deleteLead}>
            <input type="hidden" name="id" value={lead.id} />
            <button className="text-xs text-rose-600 hover:underline">Apagar pedido (spam)</button>
          </form>
        </div>
      </div>
    </>
  );
}
