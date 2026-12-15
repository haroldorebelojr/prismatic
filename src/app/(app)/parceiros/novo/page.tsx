import { PageHeader } from "@/components/ui";
import { PartnerForm } from "../partner-form";

export const metadata = { title: "Novo parceiro" };

export default function NewPartnerPage() {
  return (
    <>
      <PageHeader title="Novo parceiro" subtitle="Quem indica seus serviços e recebe comissão quando o cliente paga." />
      <PartnerForm />
    </>
  );
}
