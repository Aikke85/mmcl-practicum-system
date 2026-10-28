"use server";

import { getCurrentProfile } from "@/lib/auth";
import { audit } from "@/lib/audit";

/** Records a successful sign-in in the audit log. Called right after login. */
export async function recordLogin() {
  const me = await getCurrentProfile();
  if (me) await audit(me, "auth.login", "profiles", me.id);
  return Boolean(me);
}
