import type { Metadata } from "next";
import { Bricolage_Grotesque, Instrument_Serif, Monoton, Pacifico, Tilt_Neon, Yellowtail } from "next/font/google";
import { getSite } from "@/lib/site-server";
import { whatsappLink } from "@/lib/site";
import { SiteFooter } from "./_components/footer";
import { SiteHeader } from "./_components/header";
import "./site.css";

const display = Bricolage_Grotesque({ variable: "--font-display", subsets: ["latin"], weight: ["400", "500", "600", "700", "800"] });
const serif = Instrument_Serif({ variable: "--font-serif", subsets: ["latin"], weight: "400", style: ["italic"] });
// fontes do simulador de neon e das capas desenhadas
const neonScript = Yellowtail({ variable: "--font-neon-script", subsets: ["latin"], weight: "400" });
const neonTube = Tilt_Neon({ variable: "--font-neon-tube", subsets: ["latin"] });
const neonRound = Pacifico({ variable: "--font-neon-round", subsets: ["latin"], weight: "400" });
const neonRetro = Monoton({ variable: "--font-neon-retro", subsets: ["latin"], weight: "400" });

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSite();
  return {
    title: { default: `${s.company} · Neon LED, letra caixa e acrílico a laser`, template: `%s · ${s.company}` },
    description: s.subheadline,
    openGraph: { title: s.company, description: s.subheadline, type: "website", locale: "pt_BR" },
  };
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const s = await getSite();
  const wa = whatsappLink(s.whatsapp, `Olá! Vim pelo site da ${s.company}.`);
  return (
    <div className={`site-root site-grain ${display.variable} ${serif.variable} ${neonScript.variable} ${neonTube.variable} ${neonRound.variable} ${neonRetro.variable} min-h-screen`}>
      <SiteHeader company={s.company} />
      {children}
      <SiteFooter site={s} />
      {wa && (
        <a
          href={wa}
          target="_blank"
          rel="noopener"
          aria-label="Conversar no WhatsApp"
          className="group fixed right-5 bottom-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#25d366] text-[#07060b] shadow-[0_10px_40px_-8px_rgba(37,211,102,0.7)] transition hover:scale-110"
        >
          <span className="absolute inset-0 animate-ping rounded-full bg-[#25d366] opacity-25" />
          <svg viewBox="0 0 24 24" className="relative h-7 w-7" fill="currentColor" aria-hidden>
            <path d="M12.04 2a9.9 9.9 0 0 0-8.5 15l-1.4 5 5.1-1.3A9.9 9.9 0 1 0 12.04 2Zm0 18.1a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-3-.2-.3a8.2 8.2 0 1 1 6.9 3.8Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.8-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.1 5.1 0 0 0 1.1 2.7 11.6 11.6 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3Z" />
          </svg>
        </a>
      )}
    </div>
  );
}
