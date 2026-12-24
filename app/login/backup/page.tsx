import { Suspense } from "react";
import type { Metadata } from "next";
import css from "../login.module.css";
import { LoginShell } from "../LoginShell";
import { PasswordForm } from "../PasswordForm";

export const dynamic = "force-dynamic";
// Unlisted: no link points here, and search engines are told not to index it.
export const metadata: Metadata = { robots: { index: false, follow: false } };

/** The backup administrator's password sign-in, for when Microsoft sign-in is unavailable. */
export default function BackupLoginPage() {
  return (
    <LoginShell>
      <Suspense>
        <PasswordForm variant="backup" />
      </Suspense>
      <p className={css.help}>Every sign-in on this page is recorded in the audit log.</p>
    </LoginShell>
  );
}
