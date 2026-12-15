import "server-only";
import nodemailer from "nodemailer";

/** SMTP vem só das variáveis de ambiente do servidor (nunca do banco). */
export function mailConfigured() {
  return Boolean(process.env.SMTP_HOST && (process.env.SMTP_FROM || process.env.SMTP_USER));
}

export async function sendMail(msg: { to: string; subject: string; text: string; html?: string; replyTo?: string | null }) {
  const port = Number(process.env.SMTP_PORT || 587);
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
  await transport.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: msg.to,
    subject: msg.subject,
    text: msg.text,
    html: msg.html,
    replyTo: msg.replyTo || undefined,
  });
}

/** Endereço público do sistema, para os links enviados ao cliente. */
export function publicBaseUrl(hostHeader?: string | null, proto?: string | null) {
  const env = process.env.PUBLIC_URL?.replace(/\/$/, "");
  if (env) return env;
  return hostHeader ? `${proto || "http"}://${hostHeader}` : "http://localhost:3000";
}
