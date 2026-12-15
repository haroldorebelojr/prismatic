import { SettingsTabs } from "@/components/config-fields";
import { PageHeader } from "@/components/ui";
import { getCalcConfigs } from "@/lib/calc-config-server";
import { InstallConfigForm } from "./install-config-form";

export const metadata = { title: "Configurações · Instalação" };

export default async function InstallConfigPage() {
  const { install } = await getCalcConfigs();
  return (
    <>
      <PageHeader title="Configurações" subtitle="Fatores da calculadora de instalação. Ajuste conforme sua região e fornecedores." />
      <SettingsTabs active="instalacao" />
      <InstallConfigForm initial={install} />
    </>
  );
}
