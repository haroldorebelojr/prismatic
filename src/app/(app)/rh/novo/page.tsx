import { PageHeader } from "@/components/ui";
import { EmployeeForm } from "../employee-form";

export const metadata = { title: "Novo funcionário" };

export default function NewEmployeePage() {
  return (
    <>
      <PageHeader title="Novo funcionário" />
      <EmployeeForm initial={{}} />
    </>
  );
}
