"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { LogOut } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { createClient } from "@/utils/supabase/client";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: number;
  mobile?: boolean; // include this item in the mobile bottom nav
};

// One shell for every role: the MMCL logo top bar from the coordinator
// portal, a fixed sidebar whose menu scrolls only when the window is too
// short, and the account block with Log out pinned at the bottom.
export function AppShell({
  items,
  title,
  name,
  sub,
  children,
}: {
  items: NavItem[];
  roleTag: string;
  title: string;
  name: string;
  sub: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  // Remount the page after every form redirect (?ok= / ?error=) so inputs show saved values, not stale typed ones.
  const searchKey = useSearchParams().toString();
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const homeHref = items[0]?.href ?? "/";

  const initials = name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("");

  async function handleLogout() {
    setIsLoggingOut(true);
    setLogoutError("");

    const { error } = await createClient().auth.signOut();
    if (error) {
      setLogoutError(error.message);
      setIsLoggingOut(false);
      return;
    }

    router.replace("/login");
    router.refresh();
  }

  const isActive = (href: string) => pathname === href || (href !== homeHref && pathname.startsWith(`${href}/`));

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-surface md:flex-row">
      <header className="fixed inset-x-0 top-0 z-20 flex h-20 items-center border-b border-border bg-white px-4 md:h-[92px] md:px-8">
        <img
          src="/images/mcl-logo.png"
          alt="Mapúa Malayan Colleges Laguna"
          className="h-11 w-auto max-w-[165px] object-contain md:h-14 md:max-w-[190px]"
        />
        <div className="ml-4 min-w-0 md:ml-[90px]">
          <h1 className="text-sm font-semibold leading-tight text-ink md:mt-1 md:text-2xl">{title}</h1>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          disabled={isLoggingOut}
          aria-label="Log out"
          className="ml-auto flex items-center gap-2 text-xs font-medium text-muted hover:text-brand disabled:opacity-50 md:hidden"
        >
          <LogOut size={16} /> {isLoggingOut ? "Logging out..." : "Log out"}
        </button>
      </header>

      {/* ---- Desktop sidebar (md and up) ---- */}
      <aside className="fixed bottom-0 left-0 top-20 z-10 hidden w-[248px] flex-col bg-navy md:top-[92px] md:flex">
        <nav className="no-scrollbar min-h-0 flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
          {items.map((it) => (
            <Link
              key={it.label}
              href={it.href}
              className={`flex items-center gap-3 rounded-lg px-3.5 py-2 text-sm font-medium ${
                isActive(it.href) ? "bg-brand text-white" : "text-white/70 hover:bg-white/10 hover:text-white"
              }`}
            >
              <it.icon size={16} />
              {it.label}
              {Boolean(it.badge) && (
                <span className="ml-auto flex h-4 w-4 items-center justify-center rounded-full bg-brand text-[10px] font-bold text-white">
                  {it.badge}
                </span>
              )}
            </Link>
          ))}
        </nav>
        <div className="shrink-0 border-t border-white/10 px-5 py-4" title={`${name} · ${sub}`}>
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-xs font-semibold text-white">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold leading-snug text-white">{name}</p>
              <p className="text-[11px] leading-snug text-white/60">{sub}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="mt-3 flex items-center gap-3 text-sm font-medium text-white/65 hover:text-white disabled:cursor-wait disabled:opacity-50"
          >
            <LogOut size={16} /> {isLoggingOut ? "Logging out..." : "Log out"}
          </button>
          {logoutError && <p className="mt-2 text-[11px] text-red-200">{logoutError}</p>}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col pt-20 md:ml-[248px] md:pt-[92px]">
        <main key={searchKey} className="flex-1 space-y-5 overflow-auto p-4 pb-20 sm:p-6 md:space-y-6 md:p-8 md:pb-8">
          {children}
        </main>

        {/* ---- Mobile bottom nav (below md) ---- */}
        <nav className="fixed bottom-0 left-0 right-0 z-10 flex overflow-x-auto border-t border-border bg-white py-2 md:hidden">
          {items.map((it) => (
            <Link key={it.label} href={it.href} className="flex min-w-[64px] flex-1 flex-col items-center gap-1 px-0.5">
              <it.icon size={18} className={isActive(it.href) ? "text-brand" : "text-muted-light"} />
              <span className={`max-w-full truncate text-[9px] font-medium ${isActive(it.href) ? "text-brand" : "text-muted-light"}`}>{it.label}</span>
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
