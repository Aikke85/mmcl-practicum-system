"use client";

import { useActionState, useState } from "react";
import { ArrowRight, Eye, EyeOff, KeyRound, Mail } from "lucide-react";
import css from "../login.module.css";
import { supervisorSignIn, type SupervisorState } from "./actions";

/** Email first; then one field for a password or an activation code, the same for every email. */
export function SupervisorForm({ activated }: { activated: boolean }) {
  const [state, action, pending] = useActionState<SupervisorState, FormData>(supervisorSignIn, { step: "email", email: "" });
  const [show, setShow] = useState(false);
  const secretStep = state.step === "secret";

  return (
    <>
      <h2 className={css.title}>Company supervisor sign-in</h2>
      <p className={css.intro}>
        {secretStep ? (
          <>
            Signing in as <strong>{state.email}</strong>.
          </>
        ) : (
          "Use the email the practicum office registered for you."
        )}
      </p>
      {activated && !state.error && (
        <p role="status" className={css.notice}>
          Your password is set. Sign in with it.
        </p>
      )}
      <form action={action} noValidate className={css.form}>
        <input type="hidden" name="step" value={state.step} />
        {secretStep ? (
          <input type="hidden" name="email" value={state.email} />
        ) : (
          <div>
            <label htmlFor="email" className={css.label}>
              Email
            </label>
            <div className={css.inputWrap}>
              <Mail className={css.icon} aria-hidden="true" />
              <input id="email" name="email" type="email" inputMode="email" autoComplete="username" defaultValue={state.email} maxLength={200} className={css.input} autoFocus />
            </div>
          </div>
        )}
        {secretStep && (
          <div>
            <label htmlFor="secret" className={css.label}>
              Password or activation code
            </label>
            <div className={css.inputWrap}>
              <KeyRound className={css.icon} aria-hidden="true" />
              <input
                id="secret"
                name="secret"
                type={show ? "text" : "password"}
                autoComplete="current-password"
                maxLength={200}
                aria-describedby="secret-hint"
                aria-invalid={Boolean(state.error)}
                className={`${css.input} ${css.password}`}
                autoFocus
              />
              <button type="button" className={css.reveal} aria-controls="secret" aria-pressed={show} aria-label={show ? "Hide" : "Show"} onClick={() => setShow((v) => !v)}>
                {show ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
              </button>
            </div>
            <p id="secret-hint" className={css.hint}>
              First time, or forgot your password? Enter the activation code your practicum coordinator gave you.
            </p>
          </div>
        )}
        {state.error && (
          <p role="alert" className={css.error}>
            {state.error}
          </p>
        )}
        <button type="submit" disabled={pending} className={css.button}>
          {pending ? <span className={css.spin} aria-hidden="true" /> : null}
          <span>{pending ? "Checking…" : secretStep ? "SIGN IN" : "CONTINUE"}</span>
          {!pending && <ArrowRight size={18} aria-hidden="true" className={css.arrow} />}
        </button>
      </form>
    </>
  );
}
