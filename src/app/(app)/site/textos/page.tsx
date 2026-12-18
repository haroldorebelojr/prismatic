import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { PageHeader } from "@/components/ui";
import { siteConfig } from "@/lib/site";
import { SiteConfigForm } from "./config-form";

export const metadata = { title: "Textos do site" };

export default async function SiteTexts() {
  const [s] = await db.select({ cfg: schema.settings.siteConfig }).from(schema.settings).where(eq(schema.settings.id, 1));
  return (
    <>
      <PageHeader
        title="Textos e contatos do site"
        subtitle="Nome, telefone, e-mail e endereço vêm de Configurações > Empresa. Aqui ficam as frases e os contatos só do site."
      />
      <div className="max-w-3xl"><SiteConfigForm cfg={siteConfig(s?.cfg)} /></div>
    </>
  );
}
