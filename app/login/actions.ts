"use server";

import { cookies } from "next/headers";
import { getSessionState, ROLE_COOKIE } from "@/lib/session";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";

/**
 * Records a successful password sign-in in the audit log. Called right after login.
 * "backup" (the unlisted backup admin page) accepts only an admin marked as the backup admin.
 * Returns false when the account may not use the system this way; the caller signs out.
 */
export async function recordLogin(variant: "school" | "backup" = "school") {
  (await cookies()).delete(ROLE_COOKIE); // a new sign-in asks for the role again
  const state = await getSessionState();
  // More than one role: the root page sends them to the role chooser.
  if (state.kind === "choose-role" && variant === "school") {
    await audit({ id: state.rows[0].user_id, email: state.rows[0].email }, "auth.login", "profiles", state.rows[0].user_id, { method: "password", roles: state.rows.length });
    return true;
  }
  if (state.kind !== "ok") {
    await audit(null, "auth.login_refused", "auth", null, { method: "password", variant, reason: state.kind });
    return false;
  }
  const me = state.profile;
  if (variant === "backup") {
    const { data } = await db().from("users").select("backup_admin").eq("user_id", me.id).maybeSingle();
    if (me.role !== "admin" || !data?.backup_admin) {
      await audit(me, "auth.login_refused", "profiles", me.id, { method: "password", variant: "backup", reason: "not the backup admin" });
      return false;
    }
  }
  await audit(me, "auth.login", "profiles", me.id, { method: "password", variant });
  return true;
}
