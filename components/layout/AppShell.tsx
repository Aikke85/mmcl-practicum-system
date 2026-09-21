"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LogOut } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import type { LucideIcon } from "lucide-react";
import { clearDemoRole, getDemoRole } from "@/lib/demo-auth";
import { createClient } from "@/utils/supabase/client";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: number;
  mobile?: boolean; // include this item in the mobile bottom nav
};

export function AppShell({
  items,
  roleTag,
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
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const mobileItems = items;
  const isCoordinatorPortal = roleTag === "Coordinator Portal";

  useEffect(() => {
    const demoRole = getDemoRole();
    const isDemoRoute = ["/student", "/faculty", "/coordinator"].some(
      (route) => pathname === route || pathname.startsWith(`${route}/`),
    );

    if (isDemoRoute && !demoRole) {
      router.replace("/login");
    }
  }, [pathname, router]);

  const initials = name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("");

  async function handleLogout() {
    setIsLoggingOut(true);
    setLogoutError("");

    const demoRole = getDemoRole();
    if (demoRole) {
      clearDemoRole();
      router.replace("/login");
      router.refresh();
      setIsLoggingOut(false);
      return;
    }

    const { error } = await createClient().auth.signOut();
    if (error) {
      setLogoutError(error.message);
      setIsLoggingOut(false);
      return;
    }

    router.replace("/login");
    router.refresh();
  }

  return (
    <div className={isCoordinatorPortal ? "h-screen overflow-hidden bg-surface flex flex-col md:flex-row" : "min-h-screen bg-surface flex flex-col md:flex-row"}>
      {isCoordinatorPortal && (
        <header className="fixed inset-x-0 top-0 z-20 flex h-20 items-center border-b border-border bg-white px-4 md:h-[92px] md:px-8">
          <img
            src="/images/mcl-logo.png"
            alt="Mapúa Malayan Colleges Laguna"
            className="h-11 w-auto max-w-[165px] object-contain md:h-14 md:max-w-[190px]"
          />
          <div className="ml-4 min-w-0 md:ml-[90px]">
            <h1 className="text-sm font-semibold leading-tight text-ink md:mt-1 md:text-2xl">{title}</h1>
          </div>
        </header>
      )}

      {/* ---- Desktop sidebar (md and up) ---- */}
      <aside className={isCoordinatorPortal ? "fixed bottom-0 left-0 top-20 z-10 hidden w-[248px] flex-col overflow-hidden bg-navy py-5 md:top-[92px] md:flex" : "hidden md:flex md:w-[248px] md:shrink-0 md:flex-col bg-navy py-5"}>
        {!isCoordinatorPortal && (
          <div className="flex items-center gap-3 px-5 pb-6 border-b border-white/10">
            <Logo size={30} />
            <div>
              <p className="text-[13px] font-semibold leading-tight text-white">
                CCIS Practicum
              </p>
              <p className="text-[11px] text-white/60">{roleTag}</p>
            </div>
          </div>
        )}
        <nav className="flex-1 py-5 space-y-1 px-3">
          {items.map((it) => {
            const active = pathname === it.href || (it.href !== "/coordinator" && pathname.startsWith(`${it.href}/`));
            return (
              <Link
                key={it.label}
                href={it.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium ${
                  active ? "bg-brand text-white" : "text-white/70 hover:bg-white/10 hover:text-white"
                }`}
              >
                <it.icon size={16} />
                {it.label}
                {it.badge && (
                  <span className="ml-auto text-[10px] text-white font-bold rounded-full w-4 h-4 flex items-center justify-center bg-brand">
                    {it.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
        <div className="px-5 pt-5 border-t border-white/10">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-xs font-semibold text-white">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-white">{name}</p>
              <p className="truncate text-[11px] text-white/60">{sub}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="mt-5 flex items-center gap-3 text-sm font-medium text-white/65 hover:text-white disabled:cursor-wait disabled:opacity-50"
          >
            <LogOut size={16} /> {isLoggingOut ? "Logging out..." : "Log out"}
          </button>
          {logoutError && <p className="mt-2 text-[11px] text-red-200">{logoutError}</p>}
        </div>
      </aside>

      <div className={isCoordinatorPortal ? "flex min-w-0 flex-1 flex-col pt-20 md:ml-[248px] md:pt-[92px]" : "flex-1 flex flex-col min-w-0"}>
        {/* ---- Desktop topbar (md and up) ---- */}
        {!isCoordinatorPortal && (
          <header className="hidden md:flex items-center px-8 py-5 bg-white border-b border-border">
            <div>
              <p className="text-xs font-medium text-muted-light">CCIS Practicum / Coordinator Portal</p>
              <h1 className="mt-1 text-xl font-semibold text-ink">{title}</h1>
            </div>
          </header>
        )}

        {/* ---- Mobile header (below md) ---- */}
        {!isCoordinatorPortal && <header className="md:hidden flex items-center justify-between px-4 py-3.5 bg-white border-b border-border sticky top-0 z-10">
          <div className="flex items-center gap-2">
            <Logo size={26} />
            <span className="text-sm font-semibold text-ink">{title}</span>
          </div>
          <span className="text-xs font-medium text-muted">Coordinator</span>
        </header>}

        <main className="flex-1 p-4 sm:p-6 md:p-8 space-y-5 md:space-y-6 overflow-auto pb-20 md:pb-8">
          {children}
        </main>

        {/* ---- Mobile bottom nav (below md) ---- */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 grid grid-cols-6 border-t border-border bg-white py-2 z-10">
          {mobileItems.map((it) => {
            const active = pathname === it.href || (it.href !== "/coordinator" && pathname.startsWith(`${it.href}/`));
            return (
              <Link
                key={it.label}
                href={it.href}
                className="flex min-w-0 flex-col items-center gap-1 px-0.5"
              >
                <it.icon
                  size={18}
                  className={active ? "text-brand" : "text-muted-light"}
                />
                <span
                  className={`max-w-full truncate text-[9px] font-medium ${
                    active ? "text-brand" : "text-muted-light"
                  }`}
                >
                  {it.label}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
