import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { SettingsTabs } from "@/components/config-fields";
import { PageHeader } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { NewUserForm, UserRow } from "./user-forms";

export const metadata = { title: "Usuários" };

export default async function UsersPage() {
  const me = await requireRole("ADMIN");
  const users = await db
    .select({ id: schema.users.id, name: schema.users.name, email: schema.users.email, role: schema.users.role, active: schema.users.active })
    .from(schema.users)
    .orderBy(asc(schema.users.name));
  return (
    <>
      <PageHeader title="Configurações" subtitle="Usuários e o que cada perfil pode fazer." />
      <SettingsTabs active="usuarios" />
      <div className="card mb-6 grid gap-4 p-5 text-sm md:grid-cols-3">
        <div>
          <div className="font-semibold">Gestor</div>
          <p className="text-slate-600">Vê e faz tudo: custos, margens, financeiro, compras, configurações e usuários.</p>
        </div>
        <div>
          <div className="font-semibold">Operador de orçamento</div>
          <ul className="ml-4 list-disc text-slate-600">
            <li>Só Orçamentos e Clientes</li>
            <li>Vê apenas os orçamentos que ele criou</li>
            <li>Não vê custo, margem, lucro nem comissão</li>
            <li>Não muda margem nem % do parceiro</li>
            <li>Desconto até o limite em Configurações → Geral</li>
            <li>Não mexe em orçamento aprovado ou cancelado, nem exclui</li>
          </ul>
        </div>
        <div>
          <div className="font-semibold">Produção</div>
          <p className="text-slate-600">Produção, Estoque, Insumos e Entregas. Não vê orçamentos nem financeiro.</p>
        </div>
      </div>
      <div className="space-y-4">
        <NewUserForm />
        {users.map((u) => <UserRow key={u.id} user={u} isMe={u.id === me.id} />)}
      </div>
    </>
  );
}
