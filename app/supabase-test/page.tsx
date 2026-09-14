import { createClient } from "@/utils/supabase/server";

export const dynamic = "force-dynamic";

// TEMPORARY DIAGNOSTIC ROUTE — /supabase-test
//
// IMPORTANT FINDING: supabase.auth.getUser() alone is NOT a reliable
// connectivity test. When there is no session cookie at all, the
// supabase-js SDK short-circuits and returns AuthSessionMissingError
// WITHOUT making any network request — so treating that as "success"
// would be a false positive. To actually verify the project is reachable
// and the key is valid, this page also makes a direct fetch to the
// project's Auth health endpoint, which always hits the network
// regardless of session state and does not require any table.
export default async function SupabaseTestPage() {
  const supabase = createClient();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

  // --- Check 1: SDK call via the existing server client ---
  let sdkOutcome = "";
  let sdkHitNetwork: boolean | "unknown" = "unknown";
  try {
    const { data, error } = await supabase.auth.getUser();
    if (error) {
      sdkOutcome = `${error.name}: ${error.message}`;
      sdkHitNetwork = error.name !== "AuthSessionMissingError";
    } else {
      sdkOutcome = data.user
        ? `User found: ${data.user.email ?? data.user.id}`
        : "No user, no error.";
      sdkHitNetwork = true;
    }
  } catch (err) {
    sdkOutcome = err instanceof Error ? err.message : String(err);
    sdkHitNetwork = true; // an exception means a request was at least attempted
  }

  // --- Check 2: direct network probe, independent of session state ---
  let probeSuccess = false;
  let probeMessage = "";
  try {
    const res = await fetch(`${url}/auth/v1/health`, {
      headers: { apikey: key },
      cache: "no-store",
    });
    const text = await res.text();
    if (res.ok) {
      probeSuccess = true;
      probeMessage = `HTTP ${res.status} from ${url}/auth/v1/health — response: ${text.slice(0, 300)}`;
    } else {
      probeSuccess = false;
      probeMessage = `HTTP ${res.status} from ${url}/auth/v1/health — response: ${text.slice(0, 300)}`;
    }
  } catch (err) {
    probeSuccess = false;
    probeMessage =
      err instanceof Error
        ? `Network-level failure: ${err.message}`
        : `Network-level failure: ${String(err)}`;
  }

  const overallSuccess = probeSuccess;

  return (
    <main
      style={{
        fontFamily: "ui-monospace, monospace",
        padding: 40,
        maxWidth: 760,
      }}
    >
      <h1 style={{ fontSize: 18, marginBottom: 4 }}>Supabase Connection Test</h1>
      <p style={{ fontSize: 12, color: "#888", marginBottom: 24 }}>
        Temporary diagnostic route — not part of the practicum system UI.
      </p>

      <p
        style={{
          fontSize: 20,
          fontWeight: 700,
          color: overallSuccess ? "#1B8A5A" : "#C8102E",
          marginBottom: 20,
        }}
      >
        {overallSuccess ? "Supabase connection successful" : "Supabase connection failed"}
      </p>

      <section style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 13, fontWeight: 700, marginBottom: 6 }}>
          Direct network probe (GET /auth/v1/health) — the real test
        </h2>
        <p style={{ fontSize: 13, whiteSpace: "pre-wrap" }}>{probeMessage}</p>
      </section>

      <section>
        <h2 style={{ fontSize: 13, fontWeight: 700, marginBottom: 6 }}>
          SDK call via utils/supabase/server.ts (supabase.auth.getUser())
        </h2>
        <p style={{ fontSize: 13, whiteSpace: "pre-wrap" }}>{sdkOutcome}</p>
        <p style={{ fontSize: 12, color: "#888", marginTop: 4 }}>
          Actually reached the network: {String(sdkHitNetwork)}
          {sdkHitNetwork === false &&
            " — the SDK short-circuited locally because there is no session cookie. This is why the probe above is needed as the real test."}
        </p>
      </section>

      <hr style={{ margin: "24px 0" }} />
      <p style={{ fontSize: 12, color: "#888" }}>Project URL: {url}</p>
      <p style={{ fontSize: 12, color: "#888" }}>
        Publishable key configured: {key && key !== "PASTE_THE_PUBLISHABLE_KEY_HERE" ? "yes" : "NO — still the placeholder value"}
      </p>
    </main>
  );
}
