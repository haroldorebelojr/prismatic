import { PageHeader } from "@/components/ui";
import { CustomerForm } from "../customer-form";

export const metadata = { title: "Novo cliente" };

export default async function NewCustomerPage({ searchParams }: PageProps<"/clientes/novo">) {
  const { voltar } = await searchParams;
  const returnTo = voltar === "orcamento" ? "/orcamentos/novo?cliente={id}" : undefined;
  return (
    <>
      <PageHeader title="Novo cliente" />
      <CustomerForm returnTo={returnTo} />
    </>
  );
}
