"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, Bell, LogOut, Search } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import type { LucideIcon } from "lucide-react";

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
  const mobileItems = items.filter((it) => it.mobile).slice(0, 4);
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("");

  return (
    <div className="min-h-screen bg-surface flex flex-col md:flex-row">
      {/* ---- Desktop sidebar (md and up) ---- */}
      <aside className="hidden md:flex md:w-[232px] md:shrink-0 md:flex-col bg-white border-r border-border py-5">
        <div className="flex items-center gap-2.5 px-5 pb-5 border-b border-border">
          <Logo size={30} />
          <div>
            <p className="text-[13px] font-semibold leading-tight text-ink">
              CCIS Practicum
            </p>
            <p className="text-[11px] text-muted-light">{roleTag}</p>
          </div>
        </div>
        <nav className="flex-1 py-3 space-y-0.5 px-2">
          {items.map((it) => {
            const active = pathname === it.href;
            return (
              <Link
                key={it.label}
                href={it.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium ${
                  active ? "bg-brand-soft text-brand" : "text-muted"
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
        <div className="px-5 pt-3 border-t border-border">
          <button
            onClick={() => router.push("/login")}
            className="flex items-center gap-3 text-sm font-medium text-muted-light"
          >
            <LogOut size={16} /> Log out
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        {/* ---- Desktop topbar (md and up) ---- */}
        <header className="hidden md:flex items-center justify-between px-8 py-4 bg-white border-b border-border">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push("/login")}
              className="text-xs font-medium text-muted-light flex items-center gap-1"
            >
              <ArrowLeft size={13} /> Log out
            </button>
            <div className="w-px h-4 bg-border" />
            <h1 className="text-lg font-semibold text-ink">{title}</h1>
          </div>
          <div className="flex items-center gap-5">
            <div className="flex items-center gap-2 rounded-full px-3 py-1.5 border border-border">
              <Search size={13} className="text-muted-light" />
              <input
                placeholder="Search…"
                className="text-xs outline-none w-28"
              />
            </div>
            <div className="relative">
              <Bell size={18} className="text-muted" />
              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-brand" />
            </div>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold bg-navy-soft text-navy">
                {initials}
              </div>
              <div>
                <p className="text-xs font-semibold leading-tight text-ink">
                  {name}
                </p>
                <p className="text-[11px] text-muted-light">{sub}</p>
              </div>
            </div>
          </div>
        </header>

        {/* ---- Mobile header (below md) ---- */}
        <header className="md:hidden flex items-center justify-between px-4 py-3.5 bg-white border-b border-border sticky top-0 z-10">
          <div className="flex items-center gap-2">
            <Logo size={26} />
            <span className="text-sm font-semibold text-ink">{title}</span>
          </div>
          <div className="relative">
            <Bell size={17} className="text-muted" />
            <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-brand" />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 md:p-8 space-y-5 md:space-y-6 overflow-auto pb-20 md:pb-8">
          {children}
        </main>

        {/* ---- Mobile bottom nav (below md) ---- */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 flex border-t border-border bg-white py-2 z-10">
          {mobileItems.map((it) => {
            const active = pathname === it.href;
            return (
              <Link
                key={it.label}
                href={it.href}
                className="flex-1 flex flex-col items-center gap-1"
              >
                <it.icon
                  size={18}
                  className={active ? "text-brand" : "text-muted-light"}
                />
                <span
                  className={`text-[10px] font-medium ${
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
