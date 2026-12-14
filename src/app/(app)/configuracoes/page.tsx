import { SettingsTabs } from "@/components/config-fields";
import { PageHeader } from "@/components/ui";
import { getSettings } from "../produtos/queries";
import { SettingsForm } from "./settings-form";

export const metadata = { title: "Configurações" };

export default async function SettingsPage() {
  const s = await getSettings();
  return (
    <>
      <PageHeader title="Configurações" subtitle="Valores usados em todos os novos orçamentos." />
      <SettingsTabs active="geral" />
      <SettingsForm s={s} />
    </>
  );
}
