import { PageHeader } from "@/components/ui";
import { PortfolioItemForm } from "../item-form";

export const metadata = { title: "Novo trabalho" };

export default function NewWork() {
  return (
    <>
      <PageHeader title="Novo trabalho" subtitle="Salve primeiro; depois envie as fotos." />
      <div className="max-w-3xl"><PortfolioItemForm /></div>
    </>
  );
}
