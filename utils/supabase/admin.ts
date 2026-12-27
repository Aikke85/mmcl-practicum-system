import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

// Server-only client that uses the secret (service role) key. It bypasses
// row-level security, so it must only be used after lib/auth.ts has checked
// the signed-in user's role. Never import this from a client component.
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("SUPABASE_SECRET_KEY is not set in .env.local. See README.");
  }
  return createSupabaseClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
