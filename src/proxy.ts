import { NextResponse, type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { canAccess, HOME, isPublicSitePath } from "@/lib/permissions";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

/** Verificação rápida: sem sessão válida, manda para o login. */
export async function proxy(req: NextRequest) {
  if (isPublicSitePath(req.nextUrl.pathname)) return NextResponse.next();
  const userId = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!userId) return NextResponse.redirect(new URL("/login", req.url));
  // O perfil é checado aqui, e não no layout: na navegação interna o Next reaproveita o layout,
  // e a checagem não rodaria. As rotas de API conferem a permissão por conta própria.
  const path = req.nextUrl.pathname;
  if (path.startsWith("/api/")) return NextResponse.next();
  const [user] = await db.select({ role: schema.users.role, active: schema.users.active }).from(schema.users).where(eq(schema.users.id, userId));
  if (!user?.active) return NextResponse.redirect(new URL("/login", req.url));
  if (!canAccess(user.role, path)) return NextResponse.redirect(new URL(HOME[user.role], req.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!login|api/health|o/|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|icon|opengraph-image).*)"],
};
