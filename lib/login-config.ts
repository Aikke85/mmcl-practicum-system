import "server-only";

/**
 * How people sign in (plan: docs/superpowers/plans/2026-12-15-microsoft-login.md).
 *  - "password":  the old email-and-password form only (default, so nothing changes until it is set).
 *  - "both":      Microsoft for school users, plus the old form for testing and the demo accounts.
 *  - "microsoft": Microsoft for school users; passwords only for company supervisors and the backup admin.
 */
export type LoginMode = "password" | "both" | "microsoft";

/**
 * The live site's mode. Set here, not in Vercel, so it changes with a push (2026-12-19); LOGIN_MODE in
 * Vercel's settings is ignored on the live site. Localhost and Vercel previews still use LOGIN_MODE.
 * If Microsoft sign-in stops working: change this to "both" and push.
 */
const LIVE_LOGIN_MODE: LoginMode = "microsoft";

export function loginMode(): LoginMode {
  if (process.env.VERCEL && process.env.VERCEL_ENV !== "preview") return LIVE_LOGIN_MODE;
  const mode = (process.env.LOGIN_MODE ?? "").trim().toLowerCase();
  return mode === "both" || mode === "microsoft" ? mode : "password";
}

/** MCL's Microsoft tenant ID. Until it is set, every Microsoft sign-in is refused (fail closed). */
export function schoolTenantId(): string | null {
  return (process.env.MS_TENANT_ID ?? "").trim().toLowerCase() || null;
}

/** School email domain(s), comma-separated. Default: MCL's student and staff domain. */
export function schoolDomains(): string[] {
  return (process.env.SCHOOL_EMAIL_DOMAINS ?? "live.mcl.edu.ph")
    .split(",")
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);
}

export function isSchoolEmail(email: string | null | undefined) {
  const domain = (email ?? "").toLowerCase().split("@")[1] ?? "";
  return schoolDomains().includes(domain);
}
