import Link from "next/link";
import { SERVICES, whatsappLink } from "@/lib/site";
import { getSite, listPortfolio } from "@/lib/site-server";
import { GiantWord, HeroLayers } from "./_components/hero-layers";
import { NeonStudio } from "./_components/neon-studio";
import { Depth, Parallax } from "./_components/parallax";
import { PrismHero } from "./_components/prism-hero";
import { Reveal } from "./_components/reveal";
import { ServiceIcon } from "./_components/service-icon";
import { SpotCard } from "./_components/spot-card";
import { WorkCard } from "./_components/work-card";

/** Última palavra da frase em itálico com o espectro. */
function Headline({ text }: { text: string }) {
  const m = text.trim().match(/^([\s\S]*?)(\S+?)([.!?…]*)$/);
  if (!m) return <>{text}</>;
  return (
    <>
      {m[1]}
      <span className="font-serif-i text-spectrum pr-[0.06em]">{m[2]}</span>
      {m[3]}
    </>
  );
}

const STEPS = [
  { n: "01", t: "Conversa", d: "Você conta a ideia, manda fotos do local, logo ou um rabisco. Visita técnica gratuita quando precisa medir." },
  { n: "02", t: "Projeto", d: "Desenhamos a peça em escala, com simulação na sua parede ou fachada, materiais e cores definidos." },
  { n: "03", t: "Fabricação", d: "Corte a laser, impressão 3D, LED e montagem na nossa oficina — com teste de luz antes de sair." },
  { n: "04", t: "Instalação", d: "Equipe própria, com plataforma quando é alto. Você só acende." },
];

export default async function Home() {
  const [site, featured] = await Promise.all([getSite(), listPortfolio({ featuredOnly: true, limit: 6 })]);
  const works = featured.length >= 3 ? featured : await listPortfolio({ limit: 6 });
  const wa = whatsappLink(site.whatsapp, `Olá! Vim pelo site da ${site.company} e quero um orçamento.`);
  const words = SERVICES.map((s) => s.name).concat(["Corte a laser", "Impressão 3D", "Instalação em altura"]);

  return (
    <main>
      {/* ------------------------------------------------------------ topo */}
      <section className="relative flex min-h-[100svh] items-end overflow-hidden pt-28 pb-14 md:items-center md:pb-24">
        <GiantWord text="LUZ · COR · FORMA" speed={-0.5} className="top-[8%] opacity-80" />
        <Parallax speed={0.35} className="absolute inset-0" innerClassName="absolute inset-0">
          <Depth depth={18} className="absolute inset-0">
            <PrismHero />
          </Depth>
        </Parallax>
        <HeroLayers />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#07060b] to-transparent" />
        <Parallax speed={-0.12} fade className="relative mx-auto w-full max-w-7xl px-5 md:px-8">
          <div className="max-w-3xl">
            <Reveal>
              <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs text-white/70 backdrop-blur">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#7cff6b] shadow-[0_0_8px_#7cff6b]" />
                Estúdio de comunicação visual · {site.serviceArea}
              </p>
            </Reveal>
            <Reveal delay={100}>
              <h1 className="font-display mt-6 text-[clamp(2.75rem,8vw,7rem)] leading-[0.92] font-semibold">
                <Headline text={site.headline} />
              </h1>
            </Reveal>
            <Reveal delay={200}>
              <p className="mt-7 max-w-xl text-lg leading-relaxed text-white/70 md:text-xl">{site.subheadline}</p>
            </Reveal>
            <Reveal delay={300} className="mt-10 flex flex-wrap gap-3">
              <Link href="/orcamento" className="btn-glow rounded-full px-7 py-4 text-base font-semibold">
                Pedir orçamento
              </Link>
              <Link href="/portfolio" className="rounded-full border border-white/20 px-7 py-4 text-base font-medium text-white/90 backdrop-blur transition hover:border-white/50 hover:bg-white/5">
                Ver trabalhos
              </Link>
            </Reveal>
          </div>
          <Reveal delay={450} className="mt-16 hidden items-center gap-3 text-xs text-white/40 md:flex">
            <span className="h-px w-10 bg-white/30" />
            Mova o mouse: a luz atravessa o acrílico
          </Reveal>
        </Parallax>
      </section>

      {/* ------------------------------------------------------------ faixa */}
      <div className="marquee-wrap overflow-hidden border-y border-white/10 py-6" aria-hidden>
        <div className="marquee">
          {[0, 1].map((k) => (
            <div key={k} className="flex shrink-0 items-center">
              {words.map((w) => (
                <span
                  key={w + k}
                  className="font-display flex items-center px-6 text-4xl font-semibold whitespace-nowrap text-transparent md:text-6xl"
                  style={{ WebkitTextStroke: "1px rgba(244,241,234,.35)" }}
                >
                  {w}
                  <span className="text-spectrum ml-12 text-3xl" style={{ WebkitTextStroke: 0 }}>
                    ✦
                  </span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ------------------------------------------------------------ serviços */}
      <section id="servicos" className="relative scroll-mt-20 overflow-hidden">
        <GiantWord text="NEON · LETRA CAIXA · ACRÍLICO" speed={0.45} className="top-16" />
        <div className="relative mx-auto max-w-7xl px-5 py-28 md:px-8 md:py-36">
          <div className="grid gap-8 md:grid-cols-12 md:items-end">
            <Reveal className="md:col-span-7">
              <p className="text-xs font-semibold tracking-[0.25em] text-[var(--muted)] uppercase">O que fazemos</p>
              <h2 className="font-display mt-4 text-5xl leading-[0.95] font-semibold md:text-7xl">
                Seis jeitos de fazer
                <br />
                sua marca <span className="font-serif-i text-spectrum">aparecer</span>.
              </h2>
            </Reveal>
            <Reveal delay={150} className="md:col-span-5">
              <p className="text-lg leading-relaxed text-white/60">
                Tudo é desenhado e fabricado aqui: laser, impressão 3D, LED e montagem. Por isso o que você aprova no projeto é o que chega na parede.
              </p>
            </Reveal>
          </div>

          <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-y-12">
            {SERVICES.map((s, i) => (
              <Parallax key={s.key} speed={[0, 0.07, 0.025][i % 3]} wideOnly>
                <Reveal delay={(i % 3) * 90}>
                  <SpotCard accent={s.accent} className="group relative flex h-full flex-col rounded-3xl border border-white/10 p-7 transition-colors duration-500 hover:border-white/25">
                    <div className="flex items-start justify-between">
                      <ServiceIcon k={s.key} color={s.accent} />
                      <span className="font-display text-sm text-white/30">0{i + 1}</span>
                    </div>
                    <h3 className="font-display mt-8 text-3xl font-semibold">{s.name}</h3>
                    <p className="mt-1 text-sm" style={{ color: s.accent }}>
                      {s.short}
                    </p>
                    <p className="mt-4 text-[15px] leading-relaxed text-white/60">{s.pitch}</p>
                    <ul className="mt-6 space-y-1.5 text-sm text-white/70">
                      {s.features.map((f) => (
                        <li key={f} className="flex items-center gap-2">
                          <span className="h-1 w-1 rounded-full" style={{ background: s.accent, boxShadow: `0 0 6px ${s.accent}` }} />
                          {f}
                        </li>
                      ))}
                    </ul>
                    <Link href={`/orcamento?servico=${s.key}`} className="mt-auto inline-flex items-center gap-2 pt-8 text-sm font-semibold text-white/90 transition group-hover:gap-3">
                      Orçar {s.name.toLowerCase()} <span aria-hidden>→</span>
                    </Link>
                  </SpotCard>
                </Reveal>
              </Parallax>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ simulador de neon */}
      <section id="neon" className="relative scroll-mt-16 overflow-hidden border-y border-white/10 bg-[#0a0910] py-28 md:py-36">
        <Parallax speed={0.3} className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2">
          <div className="h-80 w-[60rem] rounded-full bg-[#ff3d9a]/15 blur-3xl" />
        </Parallax>
        <Parallax speed={-0.2} className="pointer-events-none absolute right-0 bottom-0">
          <div className="h-96 w-96 rounded-full bg-[#38d9ff]/10 blur-3xl" />
        </Parallax>
        <GiantWord text="ACENDA ✦ ACENDA ✦ ACENDA" speed={-0.35} className="bottom-10" />
        <div className="relative mx-auto max-w-7xl px-5 md:px-8">
          <Reveal className="max-w-3xl">
            <p className="text-xs font-semibold tracking-[0.25em] text-[var(--muted)] uppercase">Estúdio de neon</p>
            <h2 className="font-display mt-4 text-5xl leading-[0.95] font-semibold md:text-7xl">
              Escreva. Escolha a cor. <span className="font-serif-i text-[#ff3d9a] [text-shadow:0_0_30px_#ff3d9a]">Acenda.</span>
            </h2>
            <p className="mt-6 max-w-xl text-lg text-white/60">Veja sua frase em neon antes de pedir. Quando gostar, mandamos o orçamento com o desenho que você montou.</p>
          </Reveal>
          <Reveal delay={150} className="mt-14">
            <NeonStudio />
          </Reveal>
        </div>
      </section>

      {/* ------------------------------------------------------------ portfólio */}
      {works.length > 0 && (
        <section id="portfolio" className="relative scroll-mt-20 overflow-hidden">
          <GiantWord text="PORTFÓLIO ✦ PORTFÓLIO" speed={0.4} className="top-10" />
          <div className="relative mx-auto max-w-7xl px-5 py-28 md:px-8 md:py-36">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <Reveal>
                <p className="text-xs font-semibold tracking-[0.25em] text-[var(--muted)] uppercase">Portfólio</p>
                <h2 className="font-display mt-4 text-5xl leading-[0.95] font-semibold md:text-7xl">
                  Trabalhos que <span className="font-serif-i text-spectrum">acendem</span>
                  <br />
                  conversas.
                </h2>
              </Reveal>
              <Reveal delay={100}>
                <Link href="/portfolio" className="rounded-full border border-white/20 px-6 py-3 text-sm font-medium transition hover:border-white/50 hover:bg-white/5">
                  Ver todo o portfólio →
                </Link>
              </Reveal>
            </div>
            <div className="mt-14 grid gap-4 md:grid-cols-12 md:gap-y-12">
              {works.map((w, i) => {
                const layout = ["md:col-span-7", "md:col-span-5", "md:col-span-4", "md:col-span-4", "md:col-span-4", "md:col-span-12"][i] ?? "md:col-span-4";
                return (
                  <Parallax key={w.id} speed={i === 5 ? 0 : ([0, 0.08, 0.03, 0.06, 0][i] ?? 0)} wideOnly className={layout}>
                    <Reveal delay={(i % 3) * 80} className="h-full">
                      <WorkCard item={w} sizes={i < 2 ? "wide" : i === 5 ? "banner" : "square"} className="h-full" />
                    </Reveal>
                  </Parallax>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------ processo */}
      <section id="processo" className="relative scroll-mt-20 overflow-hidden border-t border-white/10 py-28 md:py-36">
        <GiantWord text="01 · 02 · 03 · 04 · 01 · 02" speed={-0.4} className="bottom-0" />
        <div className="relative mx-auto max-w-7xl px-5 md:px-8">
          <Reveal className="max-w-3xl">
            <p className="text-xs font-semibold tracking-[0.25em] text-[var(--muted)] uppercase">Como fazemos</p>
            <h2 className="font-display mt-4 text-5xl leading-[0.95] font-semibold md:text-7xl">
              Da ideia à <span className="font-serif-i text-spectrum">luz acesa</span>, sem surpresa.
            </h2>
          </Reveal>
          <div className="relative mt-20 grid gap-12 md:grid-cols-4 md:gap-6">
            <div className="absolute top-6 right-0 left-0 hidden h-px md:block" style={{ background: "var(--spectrum)", opacity: 0.5 }} />
            {STEPS.map((s, i) => (
              <Reveal key={s.n} delay={i * 120} className="relative">
                <div className="relative flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-[#07060b] text-sm font-semibold">{s.n}</div>
                <h3 className="font-display mt-6 text-2xl font-semibold">{s.t}</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-white/60">{s.d}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ números */}
      <section className="border-y border-white/10 bg-[#0a0910]">
        <div className="mx-auto grid max-w-7xl grid-cols-2 md:grid-cols-4">
          {[
            { v: site.yearsActive, l: "anos acendendo marcas" },
            { v: site.projectsDone, l: "projetos entregues" },
            { v: "100%", l: "produção própria" },
            { v: "0", l: "custo na visita técnica" },
          ].map((s, i) => (
            <Reveal
              key={s.l}
              delay={i * 80}
              className={`border-white/10 px-5 py-12 md:px-8 md:py-16 ${i % 2 ? "border-l" : ""} ${i > 1 ? "border-t md:border-t-0" : ""} ${i === 2 ? "md:border-l" : ""}`}
            >
              <div className="font-display text-5xl font-semibold md:text-6xl">{s.v}</div>
              <div className="mt-2 text-sm text-white/55">{s.l}</div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------------------ chamada final */}
      <section id="contato" className="relative scroll-mt-20 overflow-hidden py-32 md:py-44">
        <Parallax speed={0.25} className="pointer-events-none absolute inset-0" innerClassName="absolute inset-0">
          <Depth depth={-30} className="absolute inset-0 opacity-70" style={{ background: "radial-gradient(ellipse 60% 50% at 50% 100%, rgba(155,107,255,.3), transparent 70%)" }} />
        </Parallax>
        <Parallax speed={-0.3} className="pointer-events-none absolute inset-0" innerClassName="absolute inset-0">
          <Depth
            depth={40}
            className="absolute inset-0 opacity-70"
            style={{
              background: "radial-gradient(ellipse 35% 35% at 20% 70%, rgba(255,61,154,.25), transparent 70%), radial-gradient(ellipse 30% 30% at 85% 30%, rgba(56,217,255,.18), transparent 70%)",
            }}
          />
        </Parallax>
        <div className="relative mx-auto max-w-5xl px-5 text-center md:px-8">
          <Reveal>
            <h2 className="font-display text-[clamp(3rem,9vw,8rem)] leading-[0.9] font-semibold">
              Vamos acender
              <br />
              <span className="font-serif-i text-spectrum">sua marca?</span>
            </h2>
          </Reveal>
          <Reveal delay={150}>
            <p className="mx-auto mt-8 max-w-xl text-lg text-white/65">Conte o que você imagina. Respondemos rápido, com ideias, prazos e o valor.</p>
          </Reveal>
          <Reveal delay={250} className="mt-10 flex flex-wrap justify-center gap-3">
            <Link href="/orcamento" className="btn-glow rounded-full px-8 py-4 text-base font-semibold">
              Pedir orçamento
            </Link>
            {wa && (
              <a href={wa} target="_blank" rel="noopener" className="rounded-full border border-white/20 px-8 py-4 text-base font-medium transition hover:border-[#25d366] hover:text-[#25d366]">
                Chamar no WhatsApp
              </a>
            )}
          </Reveal>
        </div>
      </section>
    </main>
  );
}
