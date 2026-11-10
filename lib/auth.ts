import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { getProfile } from "@/lib/db";
import type { Profile, Role } from "@/lib/types";
import { ROLE_HOME } from "@/lib/constants";

/**
 * Returns the signed-in user's profile, or null. Verified with Supabase Auth.
 * Cached per request, so the layout and the page share one Auth call and one profile query.
 */
export const getCurrentProfile = cache(async (): Promise<Profile | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const profile = await getProfile(user.id);
  if (!profile || !profile.active) return null;
  return profile;
});

/** Role-based access control: redirects unless the user has one of the roles. */
export async function requireRole(...roles: Role[]): Promise<Profile> {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  // Signed in but the wrong role: back to their own dashboard with a message (not the login form).
  if (!roles.includes(profile.role)) redirect(`${ROLE_HOME[profile.role]}?error=${encodeURIComponent("Your account can't open that page, so you're back on your dashboard.")}`);
  return profile;
}

/** Coordinators and admins share the coordinator portal; admins see every program. */
export async function requireStaff() {
  return requireRole("coordinator", "admin");
}

/** Who manages partner companies and internship postings: OSPGE staff, with admins as a backup.
 *  Coordinators lost these pages on 2026-11-10 (owner decision: the OSPGE handles companies). */
export async function requireCompanyStaff() {
  return requireRole("ospge", "admin");
}

/** Everyone who uses the coordinator portal shell. Each page and action still checks its own role. */
export async function requirePortalStaff() {
  return requireRole("coordinator", "admin", "ospge");
}

/** MOAs are the OSPGE's job; admins keep access as a backup. */
export async function requireMoaStaff() {
  return requireRole("ospge", "admin");
}
