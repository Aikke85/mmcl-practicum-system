import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/utils/supabase/server";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { ROLE_COOKIE } from "@/lib/session";
import { isSchoolEmail, loginMode, schoolTenantId } from "@/lib/login-config";
import { safePath } from "@/lib/paths";

/** Microsoft's tenant ID for this sign-in, from what Supabase stored about the Microsoft account. */
function tenantOf(user: User, providerToken: string | null | undefined): string | null {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const custom = (meta.custom_claims ?? {}) as Record<string, unknown>;
  const direct = custom.tid ?? meta.tid;
  if (typeof direct === "string" && direct) return direct.toLowerCase();
  // The issuer is https://login.microsoftonline.com/<tenant id>/v2.0
  const iss = String(meta.iss ?? custom.iss ?? "");
  const fromIss = iss.match(/login\.microsoftonline\.com\/([0-9a-f-]{36})\//i)?.[1];
  if (fromIss) return fromIss.toLowerCase();
  // Last resort: the Microsoft token Supabase received directly from Microsoft over TLS.
  try {
    const payload = JSON.parse(Buffer.from((providerToken ?? "").split(".")[1] ?? "", "base64url").toString("utf8"));
    return typeof payload.tid === "string" ? payload.tid.toLowerCase() : null;
  } catch {
    return null;
  }
}

/**
 * Microsoft sends the user back here. Checks the school tenant and email domain, links the
 * registered record on first sign-in (one record per role, same person), then lets the root page
 * route by role. The role itself is read later from our database only (lib/session.ts).
 */
export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const next = safePath(request.nextUrl.searchParams.get("next"), "/");
  const code = request.nextUrl.searchParams.get("code");
  const supabase = await createClient();
  const refuse = async (reason: string, ms: string, details: Record<string, unknown> = {}) => {
    await audit(null, "auth.microsoft_refused", "auth", null, { reason, ...details });
    await supabase.auth.signOut();
    return NextResponse.redirect(`${origin}/login?ms=${ms}`);
  };

  if (loginMode() === "password") return NextResponse.redirect(`${origin}/login`);
  if (!code) return refuse("no code", "microsoft");
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) return refuse("exchange failed", "microsoft");
  const user = data.user;
  const email = (user.email ?? "").toLowerCase();
  const tid = tenantOf(user, data.session?.provider_token);

  if (user.app_metadata?.provider !== "azure" && !(user.app_metadata?.providers ?? []).includes("azure")) return refuse("not microsoft", "microsoft");
  const pinned = schoolTenantId();
  // Until MS_TENANT_ID is set every sign-in is refused; the tenant seen is logged so it can be set.
  if (!pinned) return refuse("MS_TENANT_ID not set", "setup", { tenant_seen: tid, email_domain: email.split("@")[1] ?? null });
  if (!tid || tid !== pinned) return refuse("other tenant", "tenant", { tenant_seen: tid });
  if (!isSchoolEmail(email)) return refuse("not a school email", "tenant", { email_domain: email.split("@")[1] ?? null });

  // Already linked: done.
  const { data: linked } = await db().from("users").select("user_id").eq("auth_user_id", user.id).limit(1);
  if (!linked?.length) {
    // First sign-in: the registered rows with this verified school email (case ignored).
    // Company supervisor rows are never linked to Microsoft; they use their own sign-in.
    const { data: rows } = await db().from("users").select("user_id, role, auth_user_id").ilike("email", email.replace(/[\\%_]/g, "\\$&"));
    const school = (rows ?? []).filter((r) => r.role !== "hte");
    const otherIds = Array.from(new Set(school.map((r) => r.auth_user_id).filter((id): id is string => Boolean(id) && id !== user.id)));
    for (const otherId of otherIds) {
      // An older password sign-in for the same email moves to Microsoft; one already on Microsoft does not.
      const { data: other } = await db().auth.admin.getUserById(otherId);
      const onMicrosoft = (other.user?.identities ?? []).some((i) => i.provider === "azure");
      if (onMicrosoft) return refuse("email linked to another Microsoft sign-in", "linked");
    }
    if (school.length) {
      const ids = school.map((r) => r.user_id);
      const { error: linkError } = await db().from("users").update({ auth_user_id: user.id }).in("user_id", ids);
      if (linkError) return refuse("link failed", "microsoft");
      await audit({ id: ids[0], email }, "auth.microsoft_linked", "users", ids[0], { roles: school.map((r) => r.role), moved_from_password: otherIds.length > 0 });
    }
  }
  (await cookies()).delete(ROLE_COOKIE); // a new sign-in asks for the role again
  await audit(null, "auth.login", "auth", user.id, { method: "microsoft", email });
  // The root page reads the role from our records and sends the person to the right page.
  return NextResponse.redirect(`${origin}${next}`);
}
