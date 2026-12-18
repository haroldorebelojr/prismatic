import { isServiceKey, SERVICE_BY_KEY, whatsappLink } from "@/lib/site";
import { getSite } from "@/lib/site-server";
import { Reveal } from "../_components/reveal";
import { QuoteWizard } from "./wizard";

export const metadata = { title: "Pedir orçamento" };

export default async function QuotePage({ searchParams }: PageProps<"/orcamento">) {
  const sp = await searchParams;
  const one = (k: string) => {
    const v = sp[k];
    return (Array.isArray(v) ? v[0] : v)?.slice(0, 200) ?? "";
  };
  const servico = one("servico");
  const service = isServiceKey(servico) ? servico : null;
  const answers: Record<string, string> = {};
  if (service) {
    // o simulador de neon e o portfólio já mandam algumas respostas
    for (const f of SERVICE_BY_KEY[service].fields) {
      const v = one(f.key);
      if (!v) continue;
      if (f.kind === "choice" && !f.options.includes(v)) continue;
      answers[f.key] = v;
    }
    if (service === "NEON" && one("texto")) answers.texto = one("texto");
  }
  const fonte = one("fonte");
  const origem = one("origem");
  const site = await getSite();
  return (
    <main className="mx-auto max-w-7xl px-5 pt-36 pb-28 md:px-8 md:pt-44">
      <Reveal className="mb-16 max-w-3xl">
        <p className="text-xs font-semibold tracking-[0.25em] text-[var(--muted)] uppercase">Orçamento sem compromisso</p>
        <h1 className="font-display mt-4 text-5xl leading-[0.95] font-semibold md:text-7xl">
          Conte a ideia. <span className="font-serif-i text-spectrum">A gente acende.</span>
        </h1>
        <p className="mt-6 text-lg text-white/60">Quatro passos rápidos. Quanto mais detalhes, mais certeiro o orçamento.</p>
      </Reveal>
      <QuoteWizard
        prefill={{
          service,
          answers,
          description: fonte ? `Montei no simulador do site com a letra "${fonte}".` : "",
          source: origem === "neon" ? "neon" : origem.startsWith("portfolio:") ? origem.slice(0, 80) : "site",
        }}
        whatsapp={whatsappLink(site.whatsapp, `Olá! Acabei de mandar um pedido de orçamento pelo site da ${site.company}.`)}
      />
    </main>
  );
}
