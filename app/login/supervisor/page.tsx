import Link from "next/link";
import css from "../login.module.css";
import { LoginShell } from "../LoginShell";
import { SupervisorForm } from "./SupervisorForm";

export const dynamic = "force-dynamic";

export default async function SupervisorLoginPage(props: { searchParams: Promise<{ activated?: string }> }) {
  const { activated } = await props.searchParams;
  return (
    <LoginShell>
      <SupervisorForm activated={activated === "1"} />
      <p className={css.secondary}>
        Student or MCL staff?{" "}
        <Link href="/login" className={css.textLink}>
          Back to sign in
        </Link>
      </p>
      <p className={css.help}>Forgot your password? Ask your practicum coordinator for a new activation code.</p>
    </LoginShell>
  );
}
