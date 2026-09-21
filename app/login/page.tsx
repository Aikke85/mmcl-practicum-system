"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, Lock } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { clearDemoRole, setDemoRole } from "@/lib/demo-auth";

type Role = "student" | "faculty" | "coordinator";

const ROLES: { id: Role; label: string }[] = [
  { id: "student", label: "Student" },
  { id: "faculty", label: "Faculty Adviser" },
  { id: "coordinator", label: "Coordinator" },
];

export default function LoginPage() {
  const [role, setRole] = useState<Role>("student");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage("");

    const trimmedEmail = email.trim();
    const trimmedPassword = password.trim();

    if (!trimmedEmail || !trimmedPassword) {
      setErrorMessage("Please enter a non-empty email and password to continue the demo login.");
      return;
    }

    setIsSubmitting(true);

    try {
      // Temporary local demo authentication for UI testing only.
      // This is not production authentication and should be replaced later by the
      // real Supabase auth flow without removing the existing client setup.
      clearDemoRole();
      setDemoRole(role);
      router.replace(`/${role}`);
      router.refresh();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to continue with demo login.";
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-surface flex flex-col items-center justify-center px-6 py-16">
      <div className="flex items-center gap-2.5 mb-8">
        <Logo size={36} />
        <div>
          <p className="text-sm font-semibold leading-tight text-ink">
            CCIS Practicum System
          </p>
          <p className="text-xs text-muted-light">
            Mapúa Malayan Colleges Laguna
          </p>
        </div>
      </div>

      <form
        onSubmit={handleLogin}
        className="w-full max-w-sm rounded-2xl p-8 bg-white border border-border"
      >
        <h2 className="text-xl font-semibold text-ink mb-1">Welcome back</h2>
        <p className="text-sm text-muted mb-6">
          Log in to continue to your dashboard.
        </p>

        <div className="flex mb-6 border-b border-border">
          {ROLES.map((r) => (
            <button
              type="button"
              key={r.id}
              onClick={() => setRole(r.id)}
              className={`flex-1 pb-2.5 text-xs font-semibold transition-colors border-b-2 ${
                role === r.id
                  ? "text-brand border-brand"
                  : "text-muted-light border-transparent"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
          Temporary local demo login for UI testing only. This is not real authentication.
        </div>

        <label className="text-xs font-medium text-ink">
          {role === "student" ? "Student number / Email" : "Email address"}
        </label>
        <div className="flex items-center gap-2 rounded-lg px-3 py-2.5 mt-1.5 mb-4 border border-border">
          <Mail size={15} className="text-muted-light" />
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder={
              role === "student" ? "2023-100234" : "name@mmcl.edu.ph"
            }
            className="w-full text-sm outline-none"
          />
        </div>

        <div className="flex items-center justify-between">
          <label className="text-xs font-medium text-ink">Password</label>
          <span className="text-xs font-medium text-brand cursor-pointer">
            Forgot?
          </span>
        </div>
        <div className="flex items-center gap-2 rounded-lg px-3 py-2.5 mt-1.5 mb-6 border border-border">
          <Lock size={15} className="text-muted-light" />
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="••••••••"
            className="w-full text-sm outline-none"
          />
        </div>

        {errorMessage && (
          <p
            role="alert"
            aria-live="polite"
            className="mb-4 rounded-lg border border-brand/20 bg-brand-soft px-3 py-2 text-xs text-brand"
          >
            {errorMessage}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-3 rounded-full text-white text-sm font-semibold bg-brand hover:opacity-90 transition-opacity"
        >
          {isSubmitting ? "Opening dashboard..." : `Continue as ${role === "coordinator" ? "Coordinator" : role === "faculty" ? "Faculty Adviser" : "Student"}`}
        </button>
      </form>

      <p className="text-xs text-muted-light mt-6 max-w-sm text-center">
        Practicum accounts are provisioned by the CCIS Coordinator.
      </p>
    </div>
  );
}
