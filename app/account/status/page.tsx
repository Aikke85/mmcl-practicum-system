import Link from "next/link";
import { redirect } from "next/navigation";
import css from "@/app/login/login.module.css";
import { LoginShell } from "@/app/login/LoginShell";
import { getSessionState, hasSeveralRoles } from "@/lib/session";
import { stateHome } from "@/lib/auth";
import { db, listPrograms } from "@/lib/db";
import { getCurrentTerm } from "@/lib/practicum";
import { isSchoolEmail } from "@/lib/login-config";
import { formatDate } from "@/lib/time";
import { requestAccess, signOutAction } from "@/app/account/actions";

export const dynamic = "force-dynamic";

function SignOut() {
  return (
    <form action={signOutAction} className={css.secondary}>
      <button type="submit" className={css.textLink} style={{ background: "none", border: 0, padding: 0, cursor: "pointer", font: "inherit" }}>
        Sign out
      </button>
    </form>
  );
}

/** For a signed-in person with no usable role: deactivated, password not allowed, or not on the list. No practicum data here. */
export default async function AccountStatusPage(props: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { ok, error } = await props.searchParams;
  const state = await getSessionState();
  if (state.kind === "signed-out" || state.kind === "ok" || state.kind === "choose-role") redirect(stateHome(state));

  if (state.kind === "deactivated") {
    return (
      <LoginShell>
        <h2 className={css.title}>Account deactivated</h2>
        <p className={css.intro}>Your practicum account has been deactivated, so you can&apos;t use the system. If you think this is a mistake, contact your practicum coordinator.</p>
        <SignOut />
      </LoginShell>
    );
  }

  if (state.kind === "password-not-allowed") {
    return (
      <LoginShell>
        <h2 className={css.title}>Use Microsoft to sign in</h2>
        <p className={css.intro}>Students and MCL staff now sign in with their MCL Microsoft account, not a password.</p>
        <SignOut />
      </LoginShell>
    );
  }

  // Not on the practicum list for this term (someone with another role can still switch to it).
  const severalRoles = await hasSeveralRoles();
  const term = await getCurrentTerm();
  const canRequest = state.provider === "azure" && isSchoolEmail(state.email) && Boolean(term?.is_current);
  const [programs, { data: requests }] = await Promise.all([
    canRequest ? listPrograms() : Promise.resolve([]),
    canRequest
      ? db().from("access_request").select("status, reason, created_at, decided_at").eq("auth_user_id", state.authUserId).eq("term_id", term!.id).order("created_at", { ascending: false })
      : Promise.resolve({ data: [] as { status: string; reason: string | null; created_at: string; decided_at: string | null }[] }),
  ]);
  const latest = requests?.[0];
  const pending = latest?.status === "pending";

  return (
    <LoginShell>
      <h2 className={css.title}>Not on the practicum list</h2>
      <p className={css.intro}>You are not on the practicum list for this term yet. If you are taking practicum this term, you can request access.</p>
      {ok && (
        <p role="status" className={css.notice}>
          {ok}
        </p>
      )}
      {error && (
        <p role="alert" className={css.error}>
          {error}
        </p>
      )}
      {latest && (
        <dl className={css.facts}>
          <dt>Your request{term ? ` for ${term.name}` : ""}</dt>
          <dd>
            {latest.status === "pending" && `Waiting for your coordinator (sent ${formatDate(latest.created_at)})`}
            {latest.status === "approved" && "Approved before, but you have since been taken off the list. You can request access again."}
            {latest.status === "rejected" && "Not approved"}
          </dd>
          {latest.status === "rejected" && latest.reason && (
            <>
              <dt>Reason</dt>
              <dd>{latest.reason}</dd>
            </>
          )}
        </dl>
      )}
      {canRequest && !pending && (
        <form action={requestAccess} className={css.form}>
          <dl className={css.facts}>
            <dt>Name (from Microsoft)</dt>
            <dd>{state.name || "Not given"}</dd>
            <dt>Email (from Microsoft)</dt>
            <dd>{state.email}</dd>
          </dl>
          <div>
            <label htmlFor="student_number" className={css.label}>
              Student number
            </label>
            <input id="student_number" name="student_number" required maxLength={40} className={css.input} style={{ paddingLeft: 14 }} />
          </div>
          <div>
            <label htmlFor="program_id" className={css.label}>
              Program
            </label>
            <select id="program_id" name="program_id" required defaultValue="" className={css.input} style={{ paddingLeft: 14 }}>
              <option value="" disabled>
                Choose your program
              </option>
              {programs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} · {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="note" className={css.label}>
              Note for your coordinator (optional)
            </label>
            <textarea id="note" name="note" maxLength={500} rows={3} className={css.input} style={{ paddingLeft: 14, height: "auto", paddingTop: 10 }} />
          </div>
          <button type="submit" className={css.button}>
            {latest ? "REQUEST ACCESS AGAIN" : "REQUEST ACCESS"}
          </button>
        </form>
      )}
      {!canRequest && <p className={css.hint}>If you are a student, sign in with your MCL Microsoft account to request access. Otherwise, contact your practicum coordinator.</p>}
      {severalRoles && (
        <p className={css.secondary}>
          <Link href="/account/choose-role" prefetch={false} className={css.textLink}>
            Switch role
          </Link>
        </p>
      )}
      <SignOut />
    </LoginShell>
  );
}
