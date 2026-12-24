"use client";

import Link from "next/link";
import { useEffect } from "react";
import { BUTTON, BUTTON_BASE } from "@/components/ui/button-styles";

/** Shown while a portal page loads its data (each portal's loading.tsx). */
export function PageLoading() {
  return (
    <div role="status" aria-live="polite" className="space-y-5">
      <span className="sr-only">Loading…</span>
      {[0, 1].map((i) => (
        <div key={i} className="animate-pulse rounded-xl border border-border bg-white p-6 motion-reduce:animate-none">
          <div className="h-4 w-40 rounded bg-surface" />
          <div className="mt-5 space-y-3">
            <div className="h-3 w-full rounded bg-surface" />
            <div className="h-3 w-5/6 rounded bg-surface" />
            <div className="h-3 w-2/3 rounded bg-surface" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Shown when a page throws (each portal's error.tsx). The details stay in the server log. */
export function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div role="alert" className="rounded-xl border border-border bg-white p-6">
      <h2 className="text-[15px] font-semibold text-ink">Something went wrong</h2>
      <p className="mt-2 text-sm text-muted">
        This page could not load. Try again. If it keeps happening, tell your practicum coordinator
        {error.digest ? ` and give them this code: ${error.digest}` : ""}.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={reset} className={`${BUTTON_BASE} ${BUTTON.primary}`}>
          Try again
        </button>
        <Link href="/" className={`${BUTTON_BASE} ${BUTTON.secondary}`}>
          Go to my dashboard
        </Link>
      </div>
    </div>
  );
}
