"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { ArrowRight, Eye, EyeOff, Lock, Mail } from "lucide-react";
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
      <h2 className={css.title}>Sign In</h2>
      <p className={css.intro}>Use your MCL email and password.</p>

      {forbidden && (
        <p role="status" className={css.notice}>
          Your account does not have access to that page. Sign in with the right account.
        </p>
      )}

      <form onSubmit={handleLogin} noValidate className={css.form}>
        <div>
          <label htmlFor="email" className={css.label}>
            MCL Email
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
      <p className={css.help}>Can&apos;t sign in? Contact your practicum coordinator.</p>
    </>
  );
}

export default function LoginPage() {
  return (
    <div className={css.page}>
      <nav className={css.util} aria-label="MCL links">
        <div className={css.in}>
          <a href="https://mcl.edu.ph" target="_blank" rel="noopener noreferrer">mcl.edu.ph</a>
          <a href="https://mcl.blackboard.com" target="_blank" rel="noopener noreferrer">Blackboard</a>
        </div>
      </nav>
      <header className={css.head}>
        <div className={css.in}>
          <Image src="/images/mcl-logo.png" alt="Mapúa Malayan Colleges Laguna" width={154} height={56} priority className={css.logo} />
        </div>
      </header>

      <div className={css.stage}>
        <div className={css.card}>
          <section className={css.brand} aria-label="System">
            <div className={css.seal}>
              {/* The crest is the left part of the logo file, cropped by CSS. */}
              <span className={css.crest}>
                <Image src="/images/mcl-logo.png" alt="" width={193} height={70} />
              </span>
            </div>
            <div>
              <h1 className={css.name}>CCIS Practicum</h1>
              <p className={css.college}>College of Computer and Information Science</p>
            </div>
            <p className={css.school}>Mapúa Malayan Colleges Laguna</p>
          </section>
          <main className={css.formPane}>
            <Suspense>
              <LoginForm />
            </Suspense>
          </main>
        </div>
      </div>

      <footer className={css.copy}>
        <div className={css.in}>
          <span>Copyright {new Date().getFullYear()} | Mapúa Malayan Colleges Laguna | All Rights Reserved</span>
        </div>
      </footer>
    </div>
  );
}
