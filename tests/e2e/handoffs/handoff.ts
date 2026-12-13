// Helpers for handoff tests: the sender acts, the receiver signs in and sees it, the sender sees the result.
// The local build and the live site share one database, so every handoff test deletes the notices it caused
// and fails if any is left (docs/walkthrough/PROJECT.md, Cleanup). Shape:
//   const since = await startHandoff();
//   try { ... } finally { await deleteTestNotices(since); expect(await leftoverNotices(since)).toBe(0); }
import type { Page } from "@playwright/test";
import { db, envValue, signIn, ACCOUNTS, type Role } from "../helpers";

/**
 * The database server's current time (ISO), from the Date header of a request to Supabase, so a PC clock
 * that is off neither misses a test notice nor catches an older one. The header has whole seconds: minus 1 s.
 */
export async function startHandoff(): Promise<string> {
  const url = envValue("NEXT_PUBLIC_SUPABASE_URL");
  if (!url) throw new Error("NEXT_PUBLIC_SUPABASE_URL is not set.");
  const res = await fetch(`${url}/rest/v1/`, { method: "HEAD" });
  const date = res.headers.get("date");
  if (!date || Number.isNaN(Date.parse(date))) throw new Error("The database server sent no Date header.");
  return new Date(Date.parse(date) - 1000).toISOString();
}

let ids: string[] | undefined;

/** user_id of the six demo accounts; cleanup never touches anyone else. */
export async function demoUserIds(): Promise<string[]> {
  if (ids) return ids;
  const { data, error } = await db.from("users").select("user_id, email").in("email", Object.values(ACCOUNTS));
  if (error) throw new Error(`Could not read the demo users: ${error.message}`);
  const found = (data ?? []).map((u) => u.user_id as string);
  if (found.length !== Object.keys(ACCOUNTS).length) throw new Error(`Expected ${Object.keys(ACCOUNTS).length} demo users, found ${found.length}.`);
  ids = found;
  return ids;
}

/** Signs out (clears the session) and signs in as another demo account, saying which. */
export async function actAs(page: Page, role: Role): Promise<void> {
  console.log(`Signing in as the ${role} demo account (${ACCOUNTS[role]})`);
  await page.context().clearCookies();
  await signIn(page, role);
}

function testNotices(userIds: string[], since: string) {
  return db.from("notification").select("notification_id", { count: "exact", head: true }).in("user_id", userIds).gte("created_at", since);
}

/** Deletes the notices demo users received since `since`; returns how many. */
export async function deleteTestNotices(since: string): Promise<number> {
  const userIds = await demoUserIds();
  const { data, error } = await db.from("notification").delete().in("user_id", userIds).gte("created_at", since).select("notification_id");
  if (error) throw new Error(`Could not delete test notices: ${error.message}`);
  return data?.length ?? 0;
}

/** How many notices demo users received since `since` (0 after cleanup). */
export async function leftoverNotices(since: string): Promise<number> {
  const { count, error } = await testNotices(await demoUserIds(), since);
  if (error) throw new Error(`Could not count test notices: ${error.message}`);
  return count ?? 0;
}
