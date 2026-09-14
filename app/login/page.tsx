"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, Lock } from "lucide-react";
import { Logo } from "@/components/ui/Logo";

type Role = "student" | "faculty" | "coordinator";

const ROLES: { id: Role; label: string }[] = [
  { id: "student", label: "Student" },
  { id: "faculty", label: "Faculty Adviser" },
  { id: "coordinator", label: "Coordinator" },
];

export default function LoginPage() {
  const [role, setRole] = useState<Role>("student");
  const router = useRouter();

  function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    router.push(`/${role}`);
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

        <label className="text-xs font-medium text-ink">
          {role === "student" ? "Student number / Email" : "Email address"}
        </label>
        <div className="flex items-center gap-2 rounded-lg px-3 py-2.5 mt-1.5 mb-4 border border-border">
          <Mail size={15} className="text-muted-light" />
          <input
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
            placeholder="••••••••"
            className="w-full text-sm outline-none"
          />
        </div>

        <button
          type="submit"
          className="w-full py-3 rounded-full text-white text-sm font-semibold bg-brand hover:opacity-90 transition-opacity"
        >
          Log in
        </button>
      </form>

      <p className="text-xs text-muted-light mt-6 max-w-sm text-center">
        Practicum accounts are provisioned by the CCIS Coordinator.
      </p>
    </div>
  );
}
