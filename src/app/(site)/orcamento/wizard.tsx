"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { BUDGETS, DEADLINES, SERVICES, type ServiceKey } from "@/lib/site";
import { ServiceIcon } from "../_components/service-icon";
import { submitLead } from "./actions";

type Prefill = { service: ServiceKey | null; answers: Record<string, string>; description: string; source: string };

const STEP_TITLES = ["O que vamos criar?", "Conte os detalhes", "Prazo e investimento", "Como falamos com você?"];

export function QuoteWizard({ prefill, whatsapp }: { prefill: Prefill; whatsapp: string }) {
  const [step, setStep] = useState(prefill.service ? 1 : 0);
  const [service, setService] = useState<ServiceKey | null>(prefill.service);
  const [answers, setAnswers] = useState<Record<string, string>>(prefill.answers);
  const [description, setDescription] = useState(prefill.description);
  const [files, setFiles] = useState<File[]>([]);
  const [deadline, setDeadline] = useState("");
  const [budget, setBudget] = useState("");
  const [city, setCity] = useState("");
  const [contact, setContact] = useState({ name: "", company: "", phone: "", email: "" });
  const [error, setError] = useState("");
  const [done, setDone] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const honeypot = useRef<HTMLInputElement>(null);
  const top = useRef<HTMLDivElement>(null);

  const def = SERVICES.find((s) => s.key === service) ?? null;
  const accent = def?.accent ?? "#ff3d9a";

  const go = (n: number) => {
    setError("");
    setStep(n);
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const next = () => {
    if (step === 0 && !service) return setError("Escolha uma opção.");
    if (step === 1 && def) {
      const miss = def.fields.filter((f) => "required" in f && f.required && !answers[f.key]?.trim());
      if (miss.length) return setError(`Preencha: ${miss.map((m) => m.label.toLowerCase()).join(", ")}.`);
    }
    go(step + 1);
  };

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const all = [...files, ...Array.from(list)].slice(0, 5);
    const big = all.find((f) => f.size > 15 * 1024 * 1024);
    if (big) setError(`"${big.name}" passa de 15 MB.`);
    setFiles(all.filter((f) => f.size <= 15 * 1024 * 1024));
  };

  const send = () => {
    setError("");
    if (contact.name.trim().length < 2) return setError("Conte seu nome.");
    if (!contact.email.trim() && contact.phone.replace(/\D/g, "").length < 10) return setError("Deixe um WhatsApp com DDD ou um e-mail.");
    const fd = new FormData();
    fd.set("service", service!);
    for (const [k, v] of Object.entries(answers)) fd.set(`d_${k}`, v);
    fd.set("description", description);
    fd.set("deadline", deadline);
    fd.set("budget", budget);
    fd.set("city", city);
    fd.set("source", prefill.source);
    for (const [k, v] of Object.entries(contact)) fd.set(k, v);
    fd.set("website", honeypot.current?.value ?? "");
    for (const f of files) fd.append("files", f);
    start(async () => {
      try {
        const r = await submitLead(undefined, fd);
        if (r && "error" in r) setError(r.error);
        else if (r && "ok" in r) {
          setDone(r.firstName || contact.name.split(" ")[0]);
          top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      } catch {
        setError("Não conseguimos enviar agora. Tente de novo ou fale pelo WhatsApp.");
      }
    });
  };

  if (done != null)
    return (
      <div ref={top} className="scroll-mt-32 py-10 text-center">
        <div className="neon-text neon-flicker text-[clamp(3rem,10vw,7rem)] leading-none" style={{ "--neon": accent, fontFamily: "var(--font-neon-script)" } as React.CSSProperties}>
          Obrigado{done ? `, ${done}` : ""}!
        </div>
        <p className="mx-auto mt-10 max-w-lg text-lg text-white/70">
          Seu pedido chegou. Vamos estudar a ideia e responder em breve com sugestões, prazo e valor.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          {whatsapp && (
            <a href={whatsapp} target="_blank" rel="noopener" className="rounded-full border border-white/20 px-6 py-3 transition hover:border-[#25d366] hover:text-[#25d366]">
              Adiantar pelo WhatsApp
            </a>
          )}
          <Link href="/portfolio" className="btn-glow rounded-full px-6 py-3 font-semibold">
            Ver mais trabalhos
          </Link>
        </div>
      </div>
    );

  const pill = (active: boolean) =>
    `rounded-full border px-4 py-2.5 text-sm transition ${active ? "border-transparent text-black" : "border-white/15 text-white/75 hover:border-white/40"}`;

  return (
    <div ref={top} className="grid scroll-mt-32 gap-10 lg:grid-cols-12">
      <div className="lg:col-span-8">
        {/* progresso */}
        <div className="flex items-center gap-2" aria-label={`Passo ${step + 1} de 4`}>
          {STEP_TITLES.map((t, i) => (
            <button
              key={t}
              onClick={() => i < step && go(i)}
              disabled={i >= step}
              className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10"
              aria-label={`Voltar para: ${t}`}
            >
              <span className="block h-full transition-all duration-700" style={{ width: i <= step ? "100%" : "0%", background: i <= step ? "var(--spectrum)" : "transparent" }} />
            </button>
          ))}
        </div>
        <p className="mt-6 text-sm text-white/45">Passo {step + 1} de 4</p>
        <h2 key={step} className="font-display mt-2 animate-[fadein_.5s_ease_both] text-4xl font-semibold md:text-5xl">{STEP_TITLES[step]}</h2>

        <div key={`s${step}`} className="mt-10 animate-[fadein_.5s_ease_both]">
          {step === 0 && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {SERVICES.map((s) => (
                <button
                  key={s.key}
                  onClick={() => {
                    setService(s.key);
                    if (s.key !== service) setAnswers({});
                    setError("");
                    setTimeout(() => go(1), 180);
                  }}
                  className={`group flex flex-col items-start rounded-3xl border p-6 text-left transition duration-300 ${service === s.key ? "border-white/60 bg-white/[0.06]" : "border-white/10 hover:border-white/30 hover:bg-white/[0.03]"}`}
                  style={service === s.key ? { boxShadow: `0 0 40px -10px ${s.accent}` } : undefined}
                >
                  <ServiceIcon k={s.key} color={s.accent} />
                  <span className="font-display mt-5 text-2xl font-semibold">{s.name}</span>
                  <span className="mt-1 text-sm text-white/55">{s.short}</span>
                </button>
              ))}
            </div>
          )}

          {step === 1 && def && (
            <div className="space-y-8">
              {def.fields.map((f) => (
                <div key={f.key}>
                  <label className="mb-3 block text-sm font-medium text-white/80" htmlFor={`f-${f.key}`}>
                    {f.label}
                    {"required" in f && f.required && <span style={{ color: accent }}> *</span>}
                  </label>
                  {f.kind === "choice" ? (
                    <div className="flex flex-wrap gap-2">
                      {f.options.map((o) => (
                        <button
                          key={o}
                          type="button"
                          onClick={() => setAnswers((a) => ({ ...a, [f.key]: a[f.key] === o ? "" : o }))}
                          className={pill(answers[f.key] === o)}
                          style={answers[f.key] === o ? { background: accent, boxShadow: `0 0 24px -6px ${accent}` } : undefined}
                        >
                          {o}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="relative max-w-md">
                      <input
                        id={`f-${f.key}`}
                        inputMode={f.kind === "number" ? "decimal" : undefined}
                        value={answers[f.key] ?? ""}
                        placeholder={f.placeholder}
                        maxLength={200}
                        onChange={(e) => setAnswers((a) => ({ ...a, [f.key]: e.target.value }))}
                        className="w-full border-b border-white/20 bg-transparent py-3 pr-12 text-xl text-white outline-none transition placeholder:text-white/25 focus:border-white"
                      />
                      {f.kind === "number" && <span className="absolute right-0 bottom-3 text-white/40">{f.unit}</span>}
                    </div>
                  )}
                </div>
              ))}
              <div>
                <label htmlFor="f-desc" className="mb-3 block text-sm font-medium text-white/80">
                  Quer contar mais alguma coisa?
                </label>
                <textarea
                  id="f-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={4}
                  maxLength={4000}
                  placeholder="Ideias, referências, onde vai ficar, o que não pode faltar…"
                  className="w-full rounded-2xl border border-white/15 bg-white/[0.03] p-4 text-white outline-none transition placeholder:text-white/25 focus:border-white/50"
                />
              </div>
              <div>
                <span className="mb-3 block text-sm font-medium text-white/80">Fotos do local, logo ou referências</span>
                <label
                  className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-white/20 px-6 py-8 text-center transition hover:border-white/50 hover:bg-white/[0.02]"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    addFiles(e.dataTransfer.files);
                  }}
                >
                  <input type="file" multiple className="sr-only" onChange={(e) => addFiles(e.target.files)} accept="image/*,.pdf,.ai,.cdr,.eps,.svg,.dxf,.dwg,.zip" />
                  <span className="text-2xl" aria-hidden>⤒</span>
                  <span className="mt-2 text-white/80">Arraste aqui ou toque para escolher</span>
                  <span className="mt-1 text-xs text-white/40">Até 5 arquivos de 15 MB · imagens, PDF, AI, CDR, SVG, DXF</span>
                </label>
                {files.length > 0 && (
                  <ul className="mt-3 space-y-1.5">
                    {files.map((f, i) => (
                      <li key={i} className="flex items-center justify-between rounded-xl bg-white/5 px-4 py-2 text-sm">
                        <span className="truncate">{f.name}</span>
                        <button type="button" className="ml-4 text-white/50 hover:text-white" onClick={() => setFiles((fs) => fs.filter((_, j) => j !== i))} aria-label={`Remover ${f.name}`}>
                          ×
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-10">
              <div>
                <span className="mb-3 block text-sm font-medium text-white/80">Para quando?</span>
                <div className="flex flex-wrap gap-2">
                  {DEADLINES.map((d) => (
                    <button key={d} type="button" onClick={() => setDeadline(deadline === d ? "" : d)} className={pill(deadline === d)} style={deadline === d ? { background: accent } : undefined}>
                      {d}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <span className="mb-1 block text-sm font-medium text-white/80">Quanto pensa investir?</span>
                <span className="mb-3 block text-xs text-white/40">Ajuda a sugerir materiais que cabem no seu orçamento. Opcional.</span>
                <div className="flex flex-wrap gap-2">
                  {BUDGETS.map((b) => (
                    <button key={b} type="button" onClick={() => setBudget(budget === b ? "" : b)} className={pill(budget === b)} style={budget === b ? { background: accent } : undefined}>
                      {b}
                    </button>
                  ))}
                </div>
              </div>
              <div className="max-w-md">
                <label htmlFor="f-city" className="mb-3 block text-sm font-medium text-white/80">
                  Cidade da instalação ou entrega
                </label>
                <input id="f-city" value={city} onChange={(e) => setCity(e.target.value)} maxLength={120} placeholder="Ex.: Campinas - SP" className="w-full border-b border-white/20 bg-transparent py-3 text-xl outline-none placeholder:text-white/25 focus:border-white" />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="grid max-w-2xl gap-8 sm:grid-cols-2">
              {(
                [
                  ["name", "Seu nome *", "Como podemos te chamar", "name"],
                  ["company", "Empresa", "Opcional", "organization"],
                  ["phone", "WhatsApp", "(19) 99999-9999", "tel"],
                  ["email", "E-mail", "voce@email.com", "email"],
                ] as const
              ).map(([k, l, ph, ac]) => (
                <div key={k}>
                  <label htmlFor={`c-${k}`} className="mb-2 block text-sm font-medium text-white/80">
                    {l}
                  </label>
                  <input
                    id={`c-${k}`}
                    autoComplete={ac}
                    type={k === "email" ? "email" : k === "phone" ? "tel" : "text"}
                    value={contact[k]}
                    placeholder={ph}
                    maxLength={160}
                    onChange={(e) => setContact((c) => ({ ...c, [k]: e.target.value }))}
                    className="w-full border-b border-white/20 bg-transparent py-3 text-lg outline-none placeholder:text-white/25 focus:border-white"
                  />
                </div>
              ))}
              <p className="text-xs text-white/40 sm:col-span-2">Deixe WhatsApp ou e-mail. Usamos só para responder este pedido.</p>
              <input ref={honeypot} name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
            </div>
          )}
        </div>

        {error && <p className="mt-8 rounded-2xl border border-[#ff2e6e]/40 bg-[#ff2e6e]/10 px-4 py-3 text-sm text-[#ffb3c6]" role="alert">{error}</p>}

        <div className="mt-12 flex items-center gap-3">
          {step > 0 && (
            <button type="button" onClick={() => go(step - 1)} className="rounded-full border border-white/15 px-6 py-3.5 text-white/80 transition hover:border-white/40">
              Voltar
            </button>
          )}
          {step > 0 && step < 3 && (
            <button type="button" onClick={next} className="btn-glow rounded-full px-8 py-3.5 font-semibold">
              Continuar
            </button>
          )}
          {step === 3 && (
            <button type="button" onClick={send} disabled={pending} className="btn-glow rounded-full px-8 py-3.5 font-semibold disabled:opacity-60">
              {pending ? "Enviando…" : "Enviar pedido"}
            </button>
          )}
        </div>
      </div>

      {/* resumo ao vivo */}
      <aside className="hidden lg:col-span-4 lg:block">
        <div className="sticky top-28 rounded-3xl border border-white/10 bg-white/[0.02] p-6">
          <p className="text-xs font-semibold tracking-[0.2em] text-[var(--muted)] uppercase">Seu pedido</p>
          {def ? (
            <>
              <div className="mt-4 flex items-center gap-3">
                <ServiceIcon k={def.key} color={def.accent} />
                <span className="font-display text-2xl font-semibold">{def.name}</span>
              </div>
              <dl className="mt-6 space-y-3 text-sm">
                {def.fields
                  .filter((f) => answers[f.key]?.trim())
                  .map((f) => (
                    <div key={f.key} className="flex justify-between gap-4 border-b border-white/5 pb-2">
                      <dt className="text-white/45">{f.label}</dt>
                      <dd className="text-right text-white/90">
                        {answers[f.key]}
                        {f.kind === "number" ? ` ${f.unit}` : ""}
                      </dd>
                    </div>
                  ))}
                {deadline && (
                  <div className="flex justify-between gap-4 border-b border-white/5 pb-2">
                    <dt className="text-white/45">Prazo</dt>
                    <dd>{deadline}</dd>
                  </div>
                )}
                {budget && (
                  <div className="flex justify-between gap-4 border-b border-white/5 pb-2">
                    <dt className="text-white/45">Investimento</dt>
                    <dd>{budget}</dd>
                  </div>
                )}
                {files.length > 0 && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-white/45">Arquivos</dt>
                    <dd>{files.length}</dd>
                  </div>
                )}
              </dl>
            </>
          ) : (
            <p className="mt-4 text-sm text-white/50">Escolha o tipo de projeto para começar.</p>
          )}
          <p className="mt-8 text-xs leading-relaxed text-white/40">Sem compromisso. A visita técnica, quando necessária, é gratuita.</p>
        </div>
      </aside>
    </div>
  );
}
