import { Suspense } from "react";
import Link from "next/link";
import css from "./login.module.css";
import { LoginShell, MicrosoftLogo } from "./LoginShell";
import { PasswordForm } from "./PasswordForm";
import { loginMode } from "@/lib/login-config";
import { safePath } from "@/lib/paths";

export const dynamic = "force-dynamic";

/** Messages from the Microsoft sign-in (app/auth/callback). Fixed texts: nothing from the URL is shown as is. */
const MS_ERRORS: Record<string, string> = {
  microsoft: "Microsoft sign-in did not finish. Try again.",
  tenant: "Sign in with your MCL Microsoft account (your @live.mcl.edu.ph email).",
  setup: "Microsoft sign-in is not set up yet. Contact the practicum office.",
  linked: "This school account is already linked to another sign-in. Contact the practicum office.",
};

type Props = { searchParams: Promise<{ next?: string; ms?: string }> };

export default async function LoginPage(props: Props) {
  const { next, ms } = await props.searchParams;
  const mode = loginMode();
  const microsoftHref = `/auth/microsoft${next ? `?next=${encodeURIComponent(safePath(next, "/"))}` : ""}`;
  const msError = ms ? MS_ERRORS[ms] : null;

  return (
    <LoginShell>
      {mode === "password" ? (
        <Suspense>
          <PasswordForm />
        </Suspense>
      ) : (
        <>
          <h2 className={css.title}>Sign In</h2>
          <p className={css.intro}>Students and MCL staff sign in with their MCL Microsoft account.</p>
          {msError && (
            <p role="alert" className={css.error}>
              {msError}
            </p>
          )}
          <a href={microsoftHref} className={css.msButton}>
            <MicrosoftLogo />
            <span>Sign in with Microsoft</span>
          </a>
          <p className={css.secondary}>
            Company supervisor?{" "}
            <Link href="/login/supervisor" className={css.textLink}>
              Sign in here
            </Link>
          </p>
          {mode === "both" && (
            <>
              <p className={css.divider}>Testing only: email and password</p>
              <Suspense>
                <PasswordForm showTitle={false} />
              </Suspense>
            </>
          )}
        </>
      )}
      <p className={css.help}>Can&apos;t sign in? Contact your practicum coordinator.</p>
    </LoginShell>
  );
}
