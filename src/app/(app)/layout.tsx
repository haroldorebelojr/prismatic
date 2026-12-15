import { requireUser } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/format";
import { logout } from "../login/actions";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { arrangeNav } from "@/lib/nav";
import { canAccess, HOME } from "@/lib/permissions";
import { Nav } from "./nav";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [prefs] = await db.select({ order: schema.users.navOrder, hidden: schema.users.navHidden }).from(schema.users).where(eq(schema.users.id, user.id));
  const path = (await headers()).get("x-pathname") ?? "/";
  if (!canAccess(user.role, path)) redirect(HOME[user.role]);
  const items = arrangeNav(prefs?.order, prefs?.hidden).filter((i) => canAccess(user.role, i.href));
  return (
    <div className="min-h-screen md:flex">
      <aside className="bg-slate-900 p-4 text-white md:sticky md:top-0 md:flex md:h-screen md:w-56 md:shrink-0 md:flex-col md:overflow-y-auto print:hidden">
        <div className="mb-4 flex items-center gap-2 md:mb-8">
          <div className="h-7 w-7 rounded-md bg-gradient-to-br from-indigo-500 via-fuchsia-500 to-amber-400" />
          <span className="font-semibold">Prismatic</span>
        </div>
        <div className="md:mb-4"><Nav key={items.map((i) => i.href + (i.hidden ? "-" : "")).join()} items={items} /></div>
        <div className="mt-4 border-t border-slate-800 pt-4 text-xs text-slate-400 md:mt-auto">
          <div className="text-slate-200">{user.name}</div>
          <div>{ROLE_LABEL[user.role]}</div>
          <form action={logout}>
            <button className="mt-2 text-slate-400 underline hover:text-white">Sair</button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-8 print:p-0">{children}</main>
    </div>
  );
}
