import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { loginMode } from "@/lib/login-config";
import { safePath } from "@/lib/paths";

/** Starts "Sign in with Microsoft": Supabase sends the browser to Microsoft, then back to /auth/callback. */
export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  if (loginMode() === "password") return NextResponse.redirect(`${origin}/login`);
  const next = safePath(request.nextUrl.searchParams.get("next"), "/");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "azure",
    options: {
      // Supabase needs the email scope from Microsoft (Supabase docs, "Sign in with Azure").
      scopes: "openid email profile",
      redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });
  if (error || !data.url) return NextResponse.redirect(`${origin}/login?ms=setup`);
  return NextResponse.redirect(data.url);
}
