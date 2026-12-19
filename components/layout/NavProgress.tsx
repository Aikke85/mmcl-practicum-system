"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { changesPage } from "@/lib/nav-progress";

/** "Loading…" in words appears only when the page takes longer than this. */
const SLOW_MS = 1000;
/** Stop if no new page ever arrives (a lost connection, or a link that leads back to this page). */
const GIVE_UP_MS = 20_000;

/**
 * Shows that a click on a link or a search was received while the next page loads: the link fades,
 * a bar runs along the top, and "Loading…" appears when it is slow. The current page stays in place.
 * Not a route loading.tsx: those froze the pages' own Save buttons (docs/lessons-learned.md, 2026-12-09).
 */
export function NavProgress() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const [state, setState] = useState<"idle" | "loading" | "slow">("idle");
  const clicked = useRef<Element | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const stop = () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
      clicked.current?.removeAttribute("data-loading");
      clicked.current = null;
      setState("idle");
    };
    const start = (el: Element) => {
      stop();
      clicked.current = el;
      el.setAttribute("data-loading", "");
      setState("loading");
      timers.current = [setTimeout(() => setState("slow"), SLOW_MS), setTimeout(stop, GIVE_UP_MS)];
    };
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // opens a new tab or window
      const link = (e.target as Element | null)?.closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement) || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
      if (changesPage(link.href, window.location.href)) start(link);
    };
    // Search and filter forms load a new page too. Forms that save say "Saving…" on their own button.
    const onSubmit = (e: SubmitEvent) => {
      const form = e.target as HTMLFormElement;
      if (form.getAttribute("method")?.toLowerCase() === "get" && !e.defaultPrevented) start(e.submitter ?? form);
    };
    // Coming back with the browser's Back button can restore this page as it was left, still "loading".
    const onShow = (e: PageTransitionEvent) => e.persisted && stop();
    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit);
    window.addEventListener("pageshow", onShow);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit);
      window.removeEventListener("pageshow", onShow);
      stop();
    };
    // The address changes when the new page is on screen: the cleanup above then ends the loading state.
  }, [pathname, search]);

  if (state === "idle") return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-50 print:hidden" data-testid="nav-progress">
      <div className="nav-progress-bar h-1 bg-action" />
      {state === "slow" && (
        <p role="status" className="mx-auto mt-3 flex w-fit items-center gap-2 rounded-full bg-navy px-4 py-2 text-sm font-semibold text-white shadow-lg">
          <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none" />
          Loading…
        </p>
      )}
    </div>
  );
}
