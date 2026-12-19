import Link from "next/link";
import css from "../../login.module.css";
import { LoginShell } from "../../LoginShell";
import { ActivateForm } from "./ActivateForm";
import { activationDetails } from "@/lib/supervisor-activation";

export const dynamic = "force-dynamic";

/** Reached only after a valid activation code: confirm the registered details, then set a password. */
export default async function ActivatePage() {
  const details = await activationDetails();
  return (
    <LoginShell>
      {!details ? (
        <>
          <h2 className={css.title}>Activation expired</h2>
          <p className={css.intro}>Enter your activation code again, or ask your practicum coordinator for a new one.</p>
          <Link href="/login/supervisor" className={css.textLink}>
            Back to supervisor sign-in
          </Link>
        </>
      ) : (
        <>
          <h2 className={css.title}>Check your details</h2>
          <p className={css.intro}>The practicum office registered you with these details.</p>
          <dl className={css.facts}>
            <dt>Name</dt>
            <dd>{details.user.name}</dd>
            <dt>Email</dt>
            <dd>{details.user.email}</dd>
            <dt>Company</dt>
            <dd>{details.company ?? "Not set"}</dd>
            {details.position && (
              <>
                <dt>Position</dt>
                <dd>{details.position}</dd>
              </>
            )}
          </dl>
          <p className={css.hint}>If anything is wrong, contact your practicum coordinator before you continue.</p>
          <ActivateForm />
        </>
      )}
    </LoginShell>
  );
}
