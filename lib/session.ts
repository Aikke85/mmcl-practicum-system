import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";
import { db, getProfile } from "@/lib/db";
import { getCurrentTerm } from "@/lib/practicum";
import { loginMode } from "@/lib/login-config";
import type { Profile, Role } from "@/lib/types";

/** The chosen role's users.user_id, for people with more than one role. Checked on every request. */
export const ROLE_COOKIE = "pms_role";

export type LinkedRow = { user_id: string; role: Role; name: string; email: string; status: string; backup_admin: boolean; details_confirmed_at: string | null };

/**
 * Where the signed-in person stands. The role comes only from our users rows linked to the
 * sign-in (auth_user_id); never from the email, the name or anything the browser sends.
 */
export type SessionState =
  | { kind: "signed-out" }
  | { kind: "ok"; profile: Profile }
  | { kind: "choose-role"; rows: LinkedRow[] }
  | { kind: "deactivated" }
  | { kind: "password-not-allowed" }
  | { kind: "not-eligible"; email: string; name: string; authUserId: string; provider: string };

const LINKED_COLUMNS = "user_id, role, name, email, status, backup_admin, details_confirmed_at";

export const getAuthUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

/** How this session signed in ("password" or "oauth"), from the verified session claims. */
const getSignInMethod = cache(async (): Promise<string | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const amr = (data?.claims?.amr ?? []) as { method?: string }[];
  return amr[0]?.method ?? null;
});

/** The users rows linked to a sign-in. Accounts created by older code (user_id = sign-in id) are linked on the way. */
export const linkedRows = cache(async (authUserId: string): Promise<LinkedRow[]> => {
  const { data } = await db().from("users").select(LINKED_COLUMNS).eq("auth_user_id", authUserId);
  if (data?.length) return data as LinkedRow[];
  const { data: legacy } = await db().from("users").select(LINKED_COLUMNS).eq("user_id", authUserId).is("auth_user_id", null).maybeSingle();
  if (!legacy) return [];
  await db().from("users").update({ auth_user_id: authUserId }).eq("user_id", authUserId);
  return [legacy as LinkedRow];
});

/** Whether the signed-in person has more than one active role (shows "Switch role" in the menu). */
export async function hasSeveralRoles(): Promise<boolean> {
  const user = await getAuthUser();
  return Boolean(user) && (await linkedRows(user!.id)).filter((r) => r.status === "active").length > 1;
}

/**
 * Whether a student may use the practicum pages: their row for the current term decides when there
 * is one (removed = no); with none, an earlier term's row keeps access to their own past records.
 */
export async function studentEligible(studentId: string | null): Promise<boolean> {
  if (!studentId) return false;
  const [term, { data }] = await Promise.all([getCurrentTerm(), db().from("student_term").select("term_id, removed_at").eq("student_id", studentId)]);
  const rows = data ?? [];
  const current = term ? rows.find((r) => r.term_id === term.id) : undefined;
  if (current) return !current.removed_at;
  return rows.some((r) => !r.removed_at);
}

export const getSessionState = cache(async (): Promise<SessionState> => {
  const user = await getAuthUser();
  if (!user) return { kind: "signed-out" };

  const all = await linkedRows(user.id);
  const active = all.filter((r) => r.status === "active");
  if (!all.length) {
    return {
      kind: "not-eligible",
      email: (user.email ?? "").toLowerCase(),
      name: String(user.user_metadata?.full_name ?? user.user_metadata?.name ?? ""),
      authUserId: user.id,
      provider: String(user.app_metadata?.provider ?? ""),
    };
  }
  if (!active.length) return { kind: "deactivated" };

  // With LOGIN_MODE "microsoft", a password session works only for supervisors and the backup admin.
  if (loginMode() === "microsoft" && (await getSignInMethod()) === "password") {
    const allowed = active.filter((r) => r.role === "hte" || (r.role === "admin" && r.backup_admin));
    if (!allowed.length) return { kind: "password-not-allowed" };
    active.splice(0, active.length, ...allowed);
  }

  let row = active.length === 1 ? active[0] : undefined;
  if (!row) {
    const chosen = (await cookies()).get(ROLE_COOKIE)?.value;
    row = active.find((r) => r.user_id === chosen);
    if (!row) return { kind: "choose-role", rows: active };
  }

  const profile = await getProfile(row.user_id);
  if (!profile || !profile.active) return { kind: "deactivated" };
  if (profile.role === "student" && !(await studentEligible(profile.student_id))) {
    return { kind: "not-eligible", email: profile.email, name: profile.full_name, authUserId: user.id, provider: String(user.app_metadata?.provider ?? "") };
  }
  return { kind: "ok", profile };
});
