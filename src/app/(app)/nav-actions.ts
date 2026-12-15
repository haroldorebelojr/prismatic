"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { cleanNavPrefs } from "@/lib/nav";

export async function saveNav(order: string[], hidden: string[]) {
  const user = await requireUser();
  const p = cleanNavPrefs(order, hidden);
  await db.update(schema.users).set({ navOrder: p.order, navHidden: p.hidden }).where(eq(schema.users.id, user.id));
  revalidatePath("/", "layout");
}

export async function resetNav() {
  const user = await requireUser();
  await db.update(schema.users).set({ navOrder: null, navHidden: null }).where(eq(schema.users.id, user.id));
  revalidatePath("/", "layout");
}
