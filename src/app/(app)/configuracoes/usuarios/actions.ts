"use server";

import bcrypt from "bcryptjs";
import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema } from "@/db";
import { requireRole } from "@/lib/auth";
import type { Role } from "@/lib/permissions";

export type UserState = { ok?: string; error?: string } | undefined;
const ROLES: Role[] = ["ADMIN", "VENDAS", "PRODUCAO"];
const roleOf = (v: FormDataEntryValue | null): Role | null => (ROLES.includes(v as Role) ? (v as Role) : null);

/** Sempre precisa sobrar pelo menos um gestor ativo além do usuário alterado. */
async function otherActiveManagers(userId: number) {
  const rows = await db
    .select({ id: schema.users.id })
    .from(schema.users)
    .where(and(eq(schema.users.role, "ADMIN"), eq(schema.users.active, true), ne(schema.users.id, userId)));
  return rows.length;
}

export async function createUser(_prev: UserState, f: FormData): Promise<UserState> {
  await requireRole("ADMIN");
  const name = String(f.get("name") ?? "").trim();
  const email = String(f.get("email") ?? "").trim().toLowerCase();
  const password = String(f.get("password") ?? "");
  const role = roleOf(f.get("role"));
  if (!name || !email || !role) return { error: "Preencha nome, e-mail e perfil." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "E-mail inválido." };
  if (password.length < 8) return { error: "A senha precisa ter pelo menos 8 caracteres." };
  const [dup] = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.email, email));
  if (dup) return { error: "Já existe um usuário com esse e-mail." };
  await db.insert(schema.users).values({ name: name.slice(0, 120), email: email.slice(0, 160), role, passwordHash: await bcrypt.hash(password, 10) });
  revalidatePath("/configuracoes/usuarios");
  return { ok: `Usuário ${name} criado. Passe o e-mail e a senha para a pessoa.` };
}

export async function updateUser(_prev: UserState, f: FormData): Promise<UserState> {
  const me = await requireRole("ADMIN");
  const id = Number(f.get("id"));
  const role = roleOf(f.get("role"));
  const active = f.get("active") === "on";
  const name = String(f.get("name") ?? "").trim();
  if (!id || !role || !name) return { error: "Dados incompletos." };
  if ((role !== "ADMIN" || !active) && (await otherActiveManagers(id)) === 0)
    return { error: "Precisa ficar pelo menos um gestor ativo." };
  if (id === me.id && !active) return { error: "Você não pode desativar o seu próprio usuário." };
  await db.update(schema.users).set({ name: name.slice(0, 120), role, active }).where(eq(schema.users.id, id));
  revalidatePath("/", "layout");
  return { ok: "Salvo." };
}

export async function resetPassword(_prev: UserState, f: FormData): Promise<UserState> {
  await requireRole("ADMIN");
  const id = Number(f.get("id"));
  const password = String(f.get("password") ?? "");
  if (password.length < 8) return { error: "A senha precisa ter pelo menos 8 caracteres." };
  await db.update(schema.users).set({ passwordHash: await bcrypt.hash(password, 10) }).where(eq(schema.users.id, id));
  return { ok: "Senha trocada." };
}
