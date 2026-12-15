/** Rascunho do e-mail do orçamento: troca {campos} do modelo de Configurações. */
export type QuoteEmailVars = {
  cliente: string;
  numero: string | number;
  titulo: string;
  total: string;
  validade: string;
  prazo: string;
  link: string;
  empresa: string;
};

export function fillTemplate(tpl: string, vars: QuoteEmailVars) {
  return tpl.replace(/\{(\w+)\}/g, (all, key: string) => (key in vars ? String(vars[key as keyof QuoteEmailVars] ?? "") : all));
}

/** Primeiro nome, para o "Olá, Fulano". Empresas ficam com o nome todo. */
export function greetingName(name: string, contactName?: string | null) {
  const base = (contactName || name).trim();
  if (!contactName && /\b(ltda|me|eireli|s\.?a\.?|epp)\b/i.test(base)) return base;
  return base.split(/\s+/)[0] ?? base;
}

export const validEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

/** Link para abrir o rascunho no Gmail do usuário (quando não há SMTP configurado). */
export function gmailComposeUrl(to: string, subject: string, body: string) {
  const p = new URLSearchParams({ view: "cm", fs: "1", to, su: subject, body });
  return `https://mail.google.com/mail/?${p.toString()}`;
}

export function mailtoUrl(to: string, subject: string, body: string) {
  return `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/** HTML simples a partir do texto: parágrafos, links clicáveis e o link do orçamento como botão. */
export function textToHtml(text: string, link: string) {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const button = `<a href="${esc(link)}" style="display:inline-block;margin-top:6px;background:#4f46e5;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">Ver e aprovar o orçamento</a>`;
  const line = (l: string) => (link && l.trim() === link ? button : esc(l).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1">$1</a>'));
  const html = text
    .replace(/\r\n?/g, "\n")
    .split(/\n{2,}/)
    .map((para) => `<p>${para.split("\n").map(line).join("<br>")}</p>`)
    .join("\n");
  return `<div style="font-family:Arial,sans-serif;font-size:14px;color:#1e293b;line-height:1.5">${html}</div>`;
}
