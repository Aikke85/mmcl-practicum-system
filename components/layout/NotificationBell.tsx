"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";
import { markNotificationsRead } from "@/app/actions";
import { Button } from "@/components/ui/SubmitButton";

export type BellItem = { id: string; at: string; title: string; from: string | null; link: string | null };

const dateText = (iso: string) => new Intl.DateTimeFormat("en-PH", { month: "short", day: "numeric", timeZone: "Asia/Manila" }).format(new Date(iso));

/**
 * The student's bell (walkthrough with aike, 2026-12-12): a pop-up with the unread notices,
 * "Mark all read" (empties the pop-up) and "See all updates" (/student/updates), instead of
 * a jump to a list on the Home page.
 */
export function NotificationBell({ unread, items, allHref }: { unread: number; items: BellItem[]; allHref: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const boxRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={boxRef} className="relative shrink-0">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="bell-panel"
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        className="relative flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-surface"
      >
        <Bell size={19} />
        {unread > 0 && (
          <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-action px-1 text-[10px] font-bold text-white ring-2 ring-white" aria-hidden="true">
            {unread}
          </span>
        )}
      </button>

      {open && (
        <div
          id="bell-panel"
          role="region"
          aria-label="Notifications"
          className="fixed inset-x-2 top-14 z-30 rounded-[8px] border border-border bg-white shadow-lg md:absolute md:inset-x-auto md:right-0 md:top-12 md:w-96"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
            <p className="text-sm font-bold text-ink">{unread ? `${unread} unread` : "Notifications"}</p>
            {unread > 0 && (
              <form action={markNotificationsRead}>
                <input type="hidden" name="back" value={pathname} />
                <Button variant="secondary" pendingText="Marking…" className="!min-h-9 !px-3 !py-1 text-xs">
                  Mark all read
                </Button>
              </form>
            )}
          </div>
          {items.length === 0 ? (
            <p className="px-4 py-6 text-sm text-muted">You&apos;re all caught up.</p>
          ) : (
            <ul className="max-h-[60vh] divide-y divide-border overflow-y-auto">
              {items.map((u) => {
                const text = (
                  <>
                    <span className="block text-sm font-semibold text-ink">{u.title}</span>
                    <span className="mt-0.5 block text-xs text-muted">
                      {dateText(u.at)}
                      {u.from ? ` · ${u.from}` : ""}
                    </span>
                  </>
                );
                return (
                  <li key={u.id}>
                    {u.link?.startsWith("/api/") ? (
                      <a href={u.link} className="block px-4 py-3 hover:bg-surface">{text}</a>
                    ) : u.link ? (
                      <Link href={u.link} className="block px-4 py-3 hover:bg-surface">{text}</Link>
                    ) : (
                      <div className="px-4 py-3">{text}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          <Link href={allHref} className="block border-t border-border px-4 py-3 text-sm font-semibold text-action hover:underline">
            See all updates
          </Link>
        </div>
      )}
    </div>
  );
}
