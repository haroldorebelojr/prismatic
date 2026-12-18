import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { Badge, Empty, PageHeader } from "@/components/ui";
import { dateBR } from "@/lib/format";
import { isServiceKey, LEAD_STATUS, LEAD_STATUS_COLOR, LEAD_STATUS_LABEL, SERVICE_BY_KEY, type LeadStatus } from "@/lib/site";

export const metadata = { title: "Pedidos do site" };

export default async function LeadsPage({ searchParams }: PageProps<"/site">) {
  const { status } = await searchParams;
  const filter = typeof status === "string" && (LEAD_STATUS as readonly string[]).includes(status) ? (status as LeadStatus) : null;
  const l = schema.siteLeads;
  const rows = await db.select().from(l).where(filter ? eq(l.status, filter) : undefined).orderBy(desc(l.createdAt)).limit(300);
  return (
    <>
      <PageHeader
        title="Pedidos do site"
        subtitle="Quem pediu orçamento pelo site. Abra o pedido para responder pelo WhatsApp ou transformar em cliente e orçamento com um clique."
      />
      <div className="mb-4 flex flex-wrap gap-2 text-sm">
        <Link href="/site" className={`rounded-full px-3 py-1 ${!filter ? "bg-slate-900 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}>Todos</Link>
        {LEAD_STATUS.map((st) => (
          <Link key={st} href={`/site?status=${st}`} className={`rounded-full px-3 py-1 ${filter === st ? "bg-slate-900 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}>
            {LEAD_STATUS_LABEL[st]}
          </Link>
        ))}
      </div>
      <div className="card overflow-x-auto">
        {rows.length === 0 ? (
          <Empty>Nenhum pedido{filter ? " com esse status" : " ainda"}. Eles chegam aqui quando alguém preenche “Pedir orçamento” no site.</Empty>
        ) : (
          <table className="table">
            <thead>
              <tr><th>Quando</th><th>Quem</th><th>Serviço</th><th>Resumo</th><th>Status</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className={r.status === "NOVO" ? "bg-fuchsia-50/40" : ""}>
                  <td className="whitespace-nowrap text-slate-500">{dateBR(r.createdAt)}</td>
                  <td>
                    <Link href={`/site/pedidos/${r.id}`} className="font-medium text-indigo-700 hover:underline">{r.name}</Link>
                    <div className="text-xs text-slate-500">{[r.company, r.phone || r.email].filter(Boolean).join(" · ")}</div>
                  </td>
                  <td className="whitespace-nowrap">{isServiceKey(r.service) ? SERVICE_BY_KEY[r.service].name : r.service}{r.source === "neon" && <span className="ml-1 text-xs text-fuchsia-600">(simulador)</span>}</td>
                  <td className="max-w-md truncate text-slate-600">{r.details.map((d) => d.value).join(" · ") || r.description}</td>
                  <td><Badge label={LEAD_STATUS_LABEL[r.status as LeadStatus] ?? r.status} color={LEAD_STATUS_COLOR[r.status as LeadStatus]} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
