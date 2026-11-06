"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Mail, Lock } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { createClient } from "@/utils/supabase/client";
import { recordLogin } from "@/app/login/actions";
import { safePath } from "@/lib/paths";

function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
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
    <form onSubmit={handleLogin} className="w-full max-w-sm rounded-2xl p-8 bg-white border border-border">
      <h2 className="text-xl font-semibold text-ink mb-1">Welcome back</h2>
      <p className="text-sm text-muted mb-6">Log in to continue to your dashboard.</p>

      {forbidden && (
        <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          Your account does not have access to that page. Log in with the right account.
        </p>
      )}

      <label className="text-xs font-medium text-ink">Email address</label>
      <div className="flex items-center gap-2 rounded-lg px-3 py-2.5 mt-1.5 mb-4 border border-border">
        <Mail size={15} className="text-muted-light" />
        <input
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="name@school.edu.ph"
          className="w-full text-sm outline-none"
        />
      </div>

      <label className="text-xs font-medium text-ink">Password</label>
      <div className="flex items-center gap-2 rounded-lg px-3 py-2.5 mt-1.5 mb-6 border border-border">
        <Lock size={15} className="text-muted-light" />
        <input
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="••••••••"
          className="w-full text-sm outline-none"
        />
      </div>

      {errorMessage && (
        <p role="alert" aria-live="polite" className="mb-4 rounded-lg border border-brand/20 bg-brand-soft px-3 py-2 text-xs text-brand">
          {errorMessage}
        </p>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full py-3 rounded-full text-white text-sm font-semibold bg-brand hover:opacity-90 transition-opacity disabled:opacity-60"
      >
        {isSubmitting ? "Signing in..." : "Log in"}
      </button>

      <p className="mt-4 text-center text-[11px] text-muted-light">Forgot your password? Ask your practicum coordinator to reset it.</p>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-surface flex flex-col items-center justify-center px-6 py-16">
      <div className="flex items-center gap-2.5 mb-8">
        <Logo size={36} />
        <div>
          <p className="text-sm font-semibold leading-tight text-ink">CCIS Practicum System</p>
          <p className="text-xs text-muted-light">Mapúa Malayan Colleges Laguna</p>
        </div>
      </div>

      <Suspense>
        <LoginForm />
      </Suspense>

      <p className="text-xs text-muted-light mt-6 max-w-sm text-center">
        Practicum accounts are provisioned by the practicum coordinator.
      </p>
    </div>
  );
}
