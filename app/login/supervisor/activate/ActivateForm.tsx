"use client";

import { useActionState } from "react";
import { ArrowRight, Lock } from "lucide-react";
import css from "../../login.module.css";
import { activateSupervisor, type ActivateState } from "../actions";

export function ActivateForm() {
  const [state, action, pending] = useActionState<ActivateState, FormData>(activateSupervisor, {});
  return (
    <form action={action} noValidate className={css.form}>
      <label className={css.hint} style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: 13.5, color: "#1b2333" }}>
        <input type="checkbox" name="details_ok" style={{ marginTop: 3 }} />
        <span>These details are correct.</span>
      </label>
      {(["password", "confirm"] as const).map((name) => (
        <div key={name}>
          <label htmlFor={name} className={css.label}>
            {name === "password" ? "New password" : "Type it again"}
          </label>
          <div className={css.inputWrap}>
            <Lock className={css.icon} aria-hidden="true" />
            <input id={name} name={name} type="password" autoComplete="new-password" minLength={8} maxLength={72} className={css.input} aria-invalid={Boolean(state.error)} />
          </div>
        </div>
      ))}
      <p className={css.hint}>8 to 72 characters.</p>
      {state.error && (
        <p role="alert" className={css.error}>
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className={css.button}>
        {pending ? <span className={css.spin} aria-hidden="true" /> : null}
        <span>{pending ? "Saving…" : "SET PASSWORD AND SIGN IN"}</span>
        {!pending && <ArrowRight size={18} aria-hidden="true" className={css.arrow} />}
      </button>
    </form>
  );
}
