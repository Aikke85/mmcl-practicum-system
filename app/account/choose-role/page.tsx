import { redirect } from "next/navigation";
import css from "@/app/login/login.module.css";
import { LoginShell } from "@/app/login/LoginShell";
import { getAuthUser, linkedRows } from "@/lib/session";
import { ROLE_LABEL } from "@/lib/constants";
import { chooseRole, signOutAction } from "@/app/account/actions";

export const dynamic = "force-dynamic";

/** For people registered with more than one role: only their own active roles are offered. */
export default async function ChooseRolePage(props: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await props.searchParams;
  const user = await getAuthUser();
  if (!user) redirect("/login");
  const rows = (await linkedRows(user.id)).filter((r) => r.status === "active");
  if (rows.length < 2) redirect("/");

  return (
    <LoginShell>
      <h2 className={css.title}>Choose a role</h2>
      <p className={css.intro}>You are registered with more than one role. Choose the one you want to use now. To switch later, sign out and sign in again.</p>
      {error && (
        <p role="alert" className={css.error}>
          {error}
        </p>
      )}
      <div className={css.form}>
        {rows.map((r) => (
          <form key={r.user_id} action={chooseRole}>
            <input type="hidden" name="id" value={r.user_id} />
            <button type="submit" className={css.msButton} style={{ width: "100%", cursor: "pointer", font: "inherit" }}>
              {ROLE_LABEL[r.role] ?? r.role}
            </button>
          </form>
        ))}
      </div>
      <form action={signOutAction} className={css.secondary}>
        <button type="submit" className={css.textLink} style={{ background: "none", border: 0, padding: 0, cursor: "pointer", font: "inherit" }}>
          Sign out
        </button>
      </form>
    </LoginShell>
  );
}
