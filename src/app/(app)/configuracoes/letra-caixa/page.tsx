import { SettingsTabs } from "@/components/config-fields";
import { PageHeader } from "@/components/ui";
import { getCalcConfigs } from "@/lib/calc-config-server";
import { listActiveMaterials } from "../../produtos/queries";
import { LetterConfigForm } from "./letter-config-form";

export const metadata = { title: "Configurações · Letra caixa" };

export default async function LetterConfigPage() {
  const [{ letter }, materials] = await Promise.all([getCalcConfigs(), listActiveMaterials()]);
  return (
    <>
      <PageHeader title="Configurações" subtitle="Fatores da calculadora de letra caixa. Ajuste conforme seus trabalhos reais." />
      <SettingsTabs active="letra" />
      <LetterConfigForm initial={letter} materials={materials} />
    </>
  );
}
