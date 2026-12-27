import { cache } from "react";
import { redirect } from "next/navigation";
import { getSessionState, type SessionState } from "@/lib/session";
import type { Profile, Role } from "@/lib/types";
import { ROLE_HOME } from "@/lib/constants";

/**
 * Returns the signed-in user's profile for the role in use, or null. Verified with Supabase Auth;
 * the role comes only from the users rows linked to the sign-in (lib/session.ts).
 * Cached per request, so the layout and the page share one Auth call and one profile query.
 */
export const getCurrentProfile = cache(async (): Promise<Profile | null> => {
  const state = await getSessionState();
  return state.kind === "ok" ? state.profile : null;
});

/** Where a signed-in person without a usable role goes: never to any practicum data. */
export function stateHome(state: SessionState): string {
  switch (state.kind) {
    case "ok":
      return ROLE_HOME[state.profile.role];
    case "choose-role":
      return "/account/choose-role";
    case "signed-out":
      return "/login";
    default:
      return "/account/status";
  }
}

/** Role-based access control: redirects unless the user has one of the roles. */
export async function requireRole(...roles: Role[]): Promise<Profile> {
  const state = await getSessionState();
  if (state.kind !== "ok") redirect(stateHome(state));
  const profile = state.profile;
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
