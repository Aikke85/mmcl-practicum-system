import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { getProfile } from "@/lib/db";
import type { Profile, Role } from "@/lib/types";

/** Returns the signed-in user's profile, or null. Verified with Supabase Auth. */
export async function getCurrentProfile(): Promise<Profile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const profile = await getProfile(user.id);
  if (!profile || !profile.active) return null;
  return profile;
}

/** Role-based access control: redirects unless the user has one of the roles. */
export async function requireRole(...roles: Role[]): Promise<Profile> {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  if (!roles.includes(profile.role)) redirect("/login?error=forbidden");
  return profile;
}

/** Coordinators and admins share the coordinator portal; admins see every program. */
export async function requireStaff() {
  return requireRole("coordinator", "admin");
}
