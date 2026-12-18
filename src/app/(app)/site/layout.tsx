import { eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireRole } from "@/lib/auth";
import { SiteTabs } from "./tabs";

export default async function SiteAdminLayout({ children }: { children: React.ReactNode }) {
  await requireRole("ADMIN");
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(schema.siteLeads).where(eq(schema.siteLeads.status, "NOVO"));
  return (
    <>
      <SiteTabs newLeads={n} />
      {children}
    </>
  );
}
