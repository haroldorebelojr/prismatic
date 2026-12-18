"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { db, schema } from "@/db";
import { mailConfigured, publicBaseUrl, sendMail } from "@/lib/mail";
import { BUDGETS, DEADLINES, isServiceKey, leadDetails, leadSummary, missingRequired, SERVICE_BY_KEY } from "@/lib/site";
import { allowSubmission, getSite } from "@/lib/site-server";
import { allowedFile, saveUpload } from "@/lib/uploads";

export type LeadState = { ok: true; firstName: string } | { error: string } | undefined;

const MAX_FILES = 5;
const MAX_FILE_BYTES = 15 * 1024 * 1024;

const Contact = z.object({
  name: z.string().trim().min(2, "Conte seu nome.").max(160),
  company: z.string().trim().max(160).optional(),
  email: z.string().trim().max(160).optional(),
  phone: z.string().trim().max(40).optional(),
  city: z.string().trim().max(120).optional(),
  description: z.string().trim().max(4000).optional(),
  deadline: z.string().optional(),
  budget: z.string().optional(),
  source: z.string().trim().max(80).optional(),
});

const str = (f: FormData, k: string) => {
  const v = f.get(k);
  return typeof v === "string" ? v : undefined;
};

export async function submitLead(_prev: LeadState, f: FormData): Promise<LeadState> {
  // campo invisível: só robôs preenchem
  if (str(f, "website")) return { ok: true, firstName: "" };

  const service = str(f, "service");
  if (!isServiceKey(service)) return { error: "Escolha o tipo de projeto." };

  const parsed = Contact.safeParse(Object.fromEntries([...f.entries()].filter(([, v]) => typeof v === "string")));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Confira os dados." };
  const c = parsed.data;
  const email = c.email || "";
  const phone = c.phone || "";
  if (!email && phone.replace(/\D/g, "").length < 10) return { error: "Deixe um WhatsApp com DDD ou um e-mail para respondermos." };
  if (email && !z.email().safeParse(email).success) return { error: "Esse e-mail não parece certo." };
  if (phone && phone.replace(/\D/g, "").length < 10) return { error: "Coloque o WhatsApp com DDD." };

  const answers: Record<string, string> = {};
  for (const fd of SERVICE_BY_KEY[service].fields) answers[fd.key] = str(f, `d_${fd.key}`) ?? "";
  const missing = missingRequired(service, answers);
  if (missing.length) return { error: `Falta preencher: ${missing.join(", ")}.` };

  const files = f.getAll("files").filter((x): x is File => x instanceof File && x.size > 0);
  if (files.length > MAX_FILES) return { error: `Envie até ${MAX_FILES} arquivos.` };
  for (const file of files) {
    if (file.size > MAX_FILE_BYTES) return { error: `"${file.name}" passa de 15 MB.` };
    if (!allowedFile(file.name)) return { error: `"${file.name}": tipo de arquivo não aceito.` };
  }

  const h = await headers();
  const ip = (h.get("x-forwarded-for")?.split(",")[0] || h.get("x-real-ip") || "local").trim().slice(0, 64);
  if (!allowSubmission(ip)) return { error: "Recebemos vários pedidos seguidos daqui. Tente de novo em alguns minutos ou fale pelo WhatsApp." };

  const details = leadDetails(service, answers);
  const values = {
    service,
    name: c.name,
    company: c.company || null,
    email: email || null,
    phone: phone || null,
    city: c.city || null,
    details,
    description: c.description || null,
    deadline: c.deadline && DEADLINES.includes(c.deadline) ? c.deadline : null,
    budget: c.budget && BUDGETS.includes(c.budget) ? c.budget : null,
    source: c.source || "site",
    ip,
  };

  const stored: { fileName: string; storedName: string; mime: string; size: number }[] = [];
  for (const file of files) stored.push({ fileName: file.name.slice(0, 200), storedName: await saveUpload(file), mime: (file.type || "application/octet-stream").slice(0, 100), size: file.size });

  const lead = await db.transaction(async (tx) => {
    const [row] = await tx.insert(schema.siteLeads).values(values).returning({ id: schema.siteLeads.id });
    if (stored.length) await tx.insert(schema.siteLeadFiles).values(stored.map((s) => ({ ...s, leadId: row.id })));
    return row;
  });

  // aviso por e-mail (se o SMTP estiver configurado); falha aqui não perde o pedido
  try {
    const site = await getSite();
    const to = site.leadNotifyEmail || site.email;
    if (mailConfigured() && to) {
      const base = publicBaseUrl(h.get("host"), h.get("x-forwarded-proto"));
      await sendMail({
        to,
        replyTo: email || null,
        subject: `Novo pedido pelo site: ${SERVICE_BY_KEY[service].name} · ${c.name}`,
        text: `${c.name}${c.company ? ` (${c.company})` : ""}\n${[phone, email].filter(Boolean).join(" · ")}\n\n${leadSummary(values)}\n\nAbrir no sistema: ${base}/site/pedidos/${lead.id}`,
      });
    }
  } catch (e) {
    console.error("aviso de pedido do site", e);
  }

  return { ok: true, firstName: c.name.split(/\s+/)[0] };
}
