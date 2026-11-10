"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import css from "./login.module.css";
import { createClient } from "@/utils/supabase/client";
import { recordLogin } from "@/app/login/actions";
import { safePath } from "@/lib/paths";

function LoginForm() {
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
    if (!(await recordLogin())) {
      await supabase.auth.signOut();
      setErrorMessage("This account is not set up for the practicum system or has been deactivated. Contact your coordinator.");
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
      <h1 className={css.title}>Sign in</h1>
      <p className={css.intro}>Use your MCL school email and password.</p>

      {forbidden && (
        <p role="status" className={css.notice}>
          Your account does not have access to that page. Sign in with the right account.
        </p>
      )}

      <form onSubmit={handleLogin} noValidate className={css.form}>
        <div>
          <label htmlFor="email" className={css.label}>
            Email
          </label>
          <div className={css.inputWrap}>
            <input
              id="email"
              type="email"
              inputMode="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="2099gkacosta@live.mcl.edu.ph"
              aria-describedby="email-hint"
              aria-invalid={Boolean(errorMessage) && !email.trim()}
              className={css.input}
            />
          </div>
          <p id="email-hint" className={css.hint}>
            Company supervisors use the email the practicum office registered for you.
          </p>
        </div>

        <div>
          <label htmlFor="password" className={css.label}>
            Password
          </label>
          <div className={css.inputWrap}>
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-invalid={Boolean(errorMessage) && !password}
              className={`${css.input} ${css.password}`}
            />
            <button type="button" className={css.reveal} aria-controls="password" aria-pressed={showPassword} onClick={() => setShowPassword((v) => !v)}>
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
        </div>

        {errorMessage && (
          <p role="alert" className={css.notice} style={{ marginTop: 0 }}>
            {errorMessage}
          </p>
        )}

        <button type="submit" disabled={isSubmitting} className={css.button}>
          {isSubmitting && <span className={css.spin} aria-hidden="true" />}
          <span>{isSubmitting ? "Signing in…" : "Sign in"}</span>
        </button>
      </form>
    </>
  );
}

export default function LoginPage() {
  return (
    <div className={css.page}>
      <main className={css.side}>
        <Image src="/images/mcl-logo.png" alt="Mapúa Malayan Colleges Laguna" width={210} height={76} priority className={css.logo} />
        <div className={css.card}>
          <p className={css.brandName}>
            <b>CCIS Practicum</b> Information System
          </p>
          <Suspense>
            <LoginForm />
          </Suspense>
          <div className={css.help}>
            <p>Can&apos;t sign in? Contact your practicum coordinator.</p>
          </div>
        </div>
        <p className={css.foot}>Mapúa Malayan Colleges Laguna, College of Computer and Information Science</p>
      </main>
    </div>
  );
}
