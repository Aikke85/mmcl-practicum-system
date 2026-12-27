"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Lock, Mail } from "lucide-react";
import css from "./login.module.css";
import { createClient } from "@/utils/supabase/client";
import { recordLogin } from "@/app/login/actions";
import { safePath } from "@/lib/paths";

/**
 * Email and password sign-in. "school" is the old form (kept while LOGIN_MODE is "password" or "both");
 * "backup" is the unlisted backup admin page, which accepts only the backup admin.
 */
export function PasswordForm({ variant = "school", showTitle = true }: { variant?: "school" | "backup"; showTitle?: boolean }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();
  const params = useSearchParams();
  const forbidden = params.get("error") === "forbidden";

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage("");
    if (!email.trim() || !password) {
      setErrorMessage("Enter your email and password.");
      return;
    }
    setIsSubmitting(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      setErrorMessage(
        error.message === "Invalid login credentials"
          ? "Wrong email or password."
          : error.message === "User is banned"
            ? "This account has been deactivated. Contact your practicum coordinator."
            : error.message,
      );
      setIsSubmitting(false);
      return;
    }
    if (!(await recordLogin(variant))) {
      await supabase.auth.signOut();
      setErrorMessage(
        variant === "backup"
          ? "Wrong email or password."
          : "This account is not set up for the practicum system, has been deactivated, or must sign in with Microsoft. Contact your coordinator.",
      );
      setIsSubmitting(false);
      return;
    }
    // The root page sends each user to their role's portal.
    const next = params.get("next");
    router.replace(safePath(next, "/"));
    router.refresh();
  }

  return (
    <>
      {showTitle && <h2 className={css.title}>{variant === "backup" ? "Backup sign-in" : "Sign In"}</h2>}
      {showTitle && <p className={css.intro}>{variant === "backup" ? "For the backup administrator only." : "Use your MCL email and password."}</p>}
      {forbidden && (
        <p role="status" className={css.notice}>
          Your account does not have access to that page. Sign in with the right account.
        </p>
      )}
      <form onSubmit={handleLogin} noValidate className={css.form}>
        <div>
          <label htmlFor="email" className={css.label}>
            {variant === "backup" ? "Email" : "MCL Email"}
          </label>
          <div className={css.inputWrap}>
            <Mail className={css.icon} aria-hidden="true" />
            <input
              id="email"
              type="email"
              inputMode="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="username@live.mcl.edu.ph"
              aria-describedby={variant === "school" ? "email-hint" : undefined}
              aria-invalid={Boolean(errorMessage) && !email.trim()}
              className={css.input}
            />
          </div>
          {variant === "school" && (
            <p id="email-hint" className={css.hint}>
              Company supervisors use the email the practicum office registered for you.
            </p>
          )}
        </div>

        <div>
          <label htmlFor="password" className={css.label}>
            Password
          </label>
          <div className={css.inputWrap}>
            <Lock className={css.icon} aria-hidden="true" />
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              aria-invalid={Boolean(errorMessage) && !password}
              className={`${css.input} ${css.password}`}
            />
            <button
              type="button"
              className={css.reveal}
              aria-controls="password"
              aria-pressed={showPassword}
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((v) => !v)}
            >
              {showPassword ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
            </button>
          </div>
        </div>

        {errorMessage && (
          <p role="alert" className={css.error}>
            {errorMessage}
          </p>
        )}

        <button type="submit" disabled={isSubmitting} className={css.button}>
          {isSubmitting ? <span className={css.spin} aria-hidden="true" /> : null}
          <span>{isSubmitting ? "Signing in…" : "SIGN IN"}</span>
          {!isSubmitting && <ArrowRight size={18} aria-hidden="true" className={css.arrow} />}
        </button>
      </form>
    </>
  );
}
