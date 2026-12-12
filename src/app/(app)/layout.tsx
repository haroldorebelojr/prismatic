import { requireUser } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/format";
import { logout } from "../login/actions";
import { Nav } from "./nav";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="min-h-screen md:flex">
      <aside className="bg-slate-900 p-4 text-white md:sticky md:top-0 md:h-screen md:w-56 md:shrink-0 print:hidden">
        <div className="mb-4 flex items-center gap-2 md:mb-8">
          <div className="h-7 w-7 rounded-md bg-gradient-to-br from-indigo-500 via-fuchsia-500 to-amber-400" />
          <span className="font-semibold">Prismatic</span>
        </div>
        <Nav />
        <div className="mt-4 border-t border-slate-800 pt-4 text-xs text-slate-400 md:absolute md:bottom-4 md:left-4 md:right-4">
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
