"use client";

import Image from "next/image";
import { NotificationBell, type BellItem } from "@/components/layout/NotificationBell";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowLeftRight, Bell, LogOut, ChevronDown, ChevronLeft, ChevronRight, Menu, MoreHorizontal, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { createClient } from "@/utils/supabase/client";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: number;
  /** Keep the count for the bell but don't show it on the menu item (student menu: the count shows once, on the bell). */
  quietBadge?: boolean;
  group?: string; // sidebar section heading
  mobile?: boolean; // include this item in the mobile bottom nav
  short?: string; // shorter label for the mobile bottom nav
};

// One shell for every role.
// - Phone (< md): compact top bar (back arrow on sub-pages, title, bell),
//   a bottom tab bar with up to 4 tabs and a "More" sheet for the rest.
// - Tablet (md): MMCL logo top bar and an icon-only sidebar rail.
// - Desktop (lg+): the full sidebar with its items grouped into sections.
export function AppShell({
  items,
  title,
  name,
  sub,
  bellItems,
  canSwitchRole = false,
  children,
}: {
  items: NavItem[];
  roleTag: string;
  title: string;
  name: string;
  sub: string;
  /** Student only: the unread notices for the bell's pop-up. Other roles' bells link to their home. */
  bellItems?: BellItem[];
  /** Shows "Switch role" above Log out, only for people registered with more than one role. */
  canSwitchRole?: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  // Remount the page after every form redirect (?ok= / ?error=) so inputs show saved values, not stale typed ones.
  const searchKey = useSearchParams().toString();
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [moreOpen, setMoreOpen] = useState(false);
  // Desktop (lg+): the sidebar can fold to the icon rail (persisted in this browser).
  // Tablet / narrow window (md): starts as the icon rail and can be expanded with the burger button.
  const [collapsed, setCollapsed] = useState(false);
  const [mdExpanded, setMdExpanded] = useState(false);
  const [isLg, setIsLg] = useState(true);
  useEffect(() => {
    setCollapsed(localStorage.getItem("sidebar-collapsed") === "1");
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setIsLg(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  const isCollapsed = isLg ? collapsed : !mdExpanded;
  const toggleSidebar = () => {
    if (isLg) {
      setCollapsed((c) => {
        localStorage.setItem("sidebar-collapsed", c ? "0" : "1");
        return !c;
      });
    } else {
      setMdExpanded((e) => !e);
    }
  };
  const textVis = `${mdExpanded ? "md:opacity-100" : "md:opacity-0"} ${collapsed ? "lg:opacity-0" : "lg:opacity-100"}`;
  const labelVis = `${mdExpanded ? "md:pointer-events-auto md:opacity-100" : "md:pointer-events-none md:opacity-0"} ${collapsed ? "lg:pointer-events-none lg:opacity-0" : "lg:pointer-events-auto lg:opacity-100"}`;
  const homeHref = items[0]?.href ?? "/";
  const unread = items[0]?.badge ?? 0;

  const sheetRef = useRef<HTMLDivElement>(null);
  const moreButtonRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const [hasMoreBelow, setHasMoreBelow] = useState(false);

  useEffect(() => {
    const el = navRef.current;
    if (!el) return;
    const check = () => setHasMoreBelow(el.scrollHeight - el.scrollTop - el.clientHeight > 6);
    check();
    el.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      el.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, [items.length, collapsed, mdExpanded]);

  useEffect(() => setMoreOpen(false), [pathname]);
  // The "More" sheet is a modal: focus moves into it, Tab stays inside it,
  // Escape closes it, and focus goes back to the More button afterwards.
  useEffect(() => {
    if (!moreOpen) return;
    const sheet = sheetRef.current;
    const moreButton = moreButtonRef.current;
    const focusable = () => Array.from(sheet?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])") ?? []);
    focusable()[0]?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMoreOpen(false);
        return;
      }
      if (e.key !== "Tab") return;
      const list = focusable();
      if (list.length === 0) return;
      const first = list[0];
      const last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      moreButton?.focus();
    };
  }, [moreOpen]);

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

  // The menu item whose path is the longest match for the current page, so detail pages
  // (e.g. /faculty/students/[id]) still highlight their section, including the home item.
  const activeHref = items
    .filter((it) => pathname === it.href || pathname.startsWith(`${it.href}/`))
    .reduce<string | null>((best, it) => (!best || it.href.length > best.length ? it.href : best), null);
  const isActive = (href: string) => href === activeHref;
  // On a sub-page (e.g. a student's detail page) or /updates, show a back arrow to its section or home.
  const parent = items.find((it) => it.href === activeHref && it.href !== pathname) ?? (pathname.endsWith("/updates") ? items[0] : undefined);
  const okParam = new URLSearchParams(searchKey).get("ok");
  useEffect(() => {
    if (!okParam) return;
    try {
      const prefix = `draft:${pathname}:`;
      for (let i = sessionStorage.length - 1; i >= 0; i--) {
        const k = sessionStorage.key(i);
        if (k?.startsWith(prefix)) sessionStorage.removeItem(k);
      }
    } catch {
      // Storage blocked.
    }
  }, [okParam, pathname]);
  const marked = items.filter((it) => it.mobile);
  const tabs = (marked.length ? marked : items).slice(0, 4);
  const moreActive = !tabs.some((it) => isActive(it.href));

  const groups = items.reduce<{ name?: string; items: NavItem[] }[]>((acc, it) => {
    const last = acc[acc.length - 1];
    if (last && last.name === it.group) last.items.push(it);
    else acc.push({ name: it.group, items: [it] });
    return acc;
  }, []);

  const updatesHref = homeHref.startsWith("/coordinator") ? "/coordinator/updates" : `${homeHref}/updates`;
  const bell = bellItems ? (
    <NotificationBell unread={unread} items={bellItems} allHref={updatesHref} />
  ) : (
    <Link
      href={`${homeHref}#notifications`}
      aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
      className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink hover:bg-surface"
    >
      <Bell size={19} />
      {Boolean(unread) &&
        (items[0]?.quietBadge ? (
          // The menu doesn't repeat the count, so the bell carries the number.
          <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-action px-1 text-[10px] font-bold text-white ring-2 ring-white" aria-hidden="true">
            {unread}
          </span>
        ) : (
          <span className="absolute right-3 top-2.5 h-2 w-2 rounded-full bg-action ring-2 ring-white" />
        ))}
    </Link>
  );

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-surface md:flex-row print:block print:h-auto print:overflow-visible print:bg-white">
      <header className="fixed inset-x-0 top-0 z-20 print:hidden flex h-14 items-center gap-2 border-b border-border bg-white px-3 md:h-[92px] md:gap-0 md:px-8">
        {parent && (
          <Link href={parent.href} aria-label={`Back to ${parent.label}`} className="-ml-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink hover:bg-surface md:hidden">
            <ArrowLeft size={19} />
          </Link>
        )}
        {/* Tablet and desktop (md+): fold or open the sidebar; its name shows on hover. In the top bar so the sidebar keeps every row. */}
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label={isCollapsed ? "Expand the menu" : "Collapse the menu"}
          aria-expanded={!isCollapsed}
          title={isCollapsed ? "Expand the menu" : "Collapse the menu"}
          className="relative -ml-4 mr-3 hidden h-10 w-10 shrink-0 items-center justify-center rounded-md text-navy hover:bg-surface md:flex"
        >
          {/* A burger with an arrow: which way the menu will move. */}
          {/* The burger sits in the button's centre, over the sidebar's icon column; the arrow is tucked at its right. */}
          <Menu size={20} aria-hidden="true" />
          {isCollapsed ? <ChevronRight size={11} strokeWidth={3} aria-hidden="true" className="absolute right-0.5" /> : <ChevronLeft size={11} strokeWidth={3} aria-hidden="true" className="absolute right-0.5" />}
        </button>
        {/* The logo goes to the role's home. Phones have no logo; their bottom bar has the home item. */}
        <Link href={homeHref} className="hidden shrink-0 rounded-md md:block">
          <Image src="/images/mmcl-logo.webp" alt="Mapúa Malayan Colleges Laguna, home" width={154} height={46} priority className="h-[46px] w-auto" />
        </Link>
        <div className={`min-w-0 flex-1 md:hidden ${parent ? "" : "pl-1"}`}>
          <h1 className="truncate text-base font-bold leading-tight text-ink">{title}</h1>
        </div>
        <div className="hidden flex-1 md:block" />
        {bell}
      </header>

      {/* ---- Sidebar: icon rail by default at md (expandable), full grouped menu by default at lg ---- */}
      <aside className={`fixed bottom-0 left-0 top-[92px] z-10 hidden print:!hidden w-[72px] flex-col overflow-hidden bg-navy transition-[width] duration-200 ease-out md:flex ${mdExpanded ? "md:w-[248px]" : "md:w-[72px]"} ${collapsed ? "lg:w-[72px]" : "lg:w-[248px]"}`}>
        <div className="relative flex min-h-0 flex-1 flex-col">
          <nav ref={navRef} aria-label="Main" className="sidebar-scroll min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3 py-4">
          {groups.map((g, gi) => (
            <div key={g.name ?? gi} className={gi ? "mt-2" : ""}>
              {g.name && (
                <div className="relative flex h-6 items-center px-[15px]">
                  <p className={`whitespace-nowrap text-xs font-semibold text-[#8597BA] transition-opacity duration-150 ${textVis}`}>{g.name}</p>
                  <span aria-hidden="true" className={`pointer-events-none absolute inset-x-[15px] top-1/2 h-px -translate-y-1/2 bg-white/15 transition-opacity duration-150 ${mdExpanded ? "md:opacity-0" : "md:opacity-100"} ${collapsed ? "lg:opacity-100" : "lg:opacity-0"}`} />
                </div>
              )}
              <div className="space-y-0.5">
                {g.items.map((it) => (
                  <Link
                    key={it.label}
                    href={it.href}
                    title={it.label}
                    aria-current={isActive(it.href) ? "page" : undefined}
                    className={`relative flex h-9 items-center justify-start rounded-md px-[15px] text-[13px] ${
                      isActive(it.href)
                        ? "bg-white font-bold text-navy before:absolute before:-left-3 before:inset-y-1.5 before:w-1 before:rounded-r before:bg-action"
                        : "font-medium text-[#C9D3E6] hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <span className="flex min-w-0 flex-1 items-center gap-2.5 overflow-hidden">
                      <it.icon size={17} className="shrink-0" />
                      <span className={`shrink-0 whitespace-nowrap leading-none transition-opacity duration-150 ${labelVis}`}>{it.label}</span>
                    </span>
                    {Boolean(it.badge) && !it.quietBadge && (
                      <span className={`absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-action px-1 text-[10px] font-bold text-white ring-2 ring-navy ${mdExpanded ? "md:static md:ml-auto md:ring-0" : "md:absolute md:right-1 md:top-1 md:ring-2 md:ring-navy"} ${collapsed ? "lg:absolute lg:right-1 lg:top-1 lg:ring-2 lg:ring-navy" : "lg:static lg:ml-auto lg:ring-0"}`}>
                        {it.badge}
                      </span>
                    )}
                  </Link>
                ))}
              </div>
            </div>
          ))}
          </nav>
          {/* Subtle fade + arrow when more tabs exist below the visible menu area. */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 bottom-0 flex h-8 items-end justify-center bg-gradient-to-t from-navy via-navy/85 to-transparent pb-1 transition-opacity duration-150 ${hasMoreBelow ? "opacity-100" : "opacity-0"}`}
          >
            <ChevronDown size={14} className="text-white/75" />
          </div>
        </div>
        <div className="shrink-0 overflow-hidden border-t border-white/10 px-3 py-4" title={`${name} · ${sub}`}>
          <div className="flex h-9 items-center justify-start gap-3 overflow-hidden px-[6px]">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-action text-xs font-bold text-white">
              {initials}
            </div>
            <div className={`w-[164px] shrink-0 transition-opacity duration-150 ${labelVis}`}>
              <p className="truncate whitespace-nowrap text-xs font-semibold leading-snug text-white">{name}</p>
              <p className="truncate whitespace-nowrap text-[11px] leading-snug text-white/60">{sub}</p>
            </div>
          </div>
          {canSwitchRole && (
            <Link href="/account/choose-role" prefetch={false} aria-label="Switch role" className="mt-3 flex h-7 items-center justify-start gap-3 overflow-hidden px-4 text-sm font-medium text-white/65 hover:text-white">
              <ArrowLeftRight size={16} className="shrink-0" /> <span className={`shrink-0 whitespace-nowrap transition-opacity duration-150 ${labelVis}`}>Switch role</span>
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            aria-label="Log out"
            className="mt-3 flex h-7 w-full items-center justify-start gap-3 overflow-hidden px-4 text-sm font-medium text-white/65 hover:text-white disabled:cursor-wait disabled:opacity-50"
          >
            <LogOut size={16} className="shrink-0" /> <span className={`shrink-0 whitespace-nowrap transition-opacity duration-150 ${labelVis}`}>{isLoggingOut ? "Logging out..." : "Log out"}</span>
          </button>
          {logoutError && <p className={`mt-2 px-4 text-[11px] text-red-200 transition-opacity duration-150 ${textVis}`}>{logoutError}</p>}
        </div>
      </aside>

      {/* min-h-0: on phones the page area must not grow past the screen, or it can't scroll. */}
      <div className={`flex min-h-0 min-w-0 flex-1 flex-col pt-14 transition-[margin] duration-200 ease-out md:pt-[92px] ${mdExpanded ? "md:ml-[248px]" : "md:ml-[72px]"} ${collapsed ? "lg:ml-[72px]" : "lg:ml-[248px]"} print:!m-0 print:!p-0`}>
        <main key={searchKey} className="flex-1 space-y-4 overflow-auto [scrollbar-gutter:stable] p-4 pb-24 sm:p-6 sm:pb-24 md:space-y-6 md:p-8 md:pb-8 print:overflow-visible print:!p-0">
          {/* Tablet and desktop: the page title (and the way back from a detail page) heads the page body. */}
          <div className="hidden md:block print:hidden">
            {parent && (
              <Link href={parent.href} className="inline-flex min-h-6 items-center gap-1 py-1 text-xs font-semibold text-muted hover:text-action">
                <ArrowLeft size={14} aria-hidden="true" /> Back to {parent.label}
              </Link>
            )}
            <h1 className="mt-1 text-2xl font-bold leading-tight text-ink">{title}</h1>
          </div>
          {children}
        </main>

        {/* ---- Mobile bottom nav (below md): up to 4 tabs plus More ---- */}
        <nav aria-label="Main" className="fixed bottom-0 left-0 right-0 z-30 flex bg-navy pb-[env(safe-area-inset-bottom)] md:hidden print:hidden">
          {tabs.map((it) => (
            <Link key={it.label} href={it.href} aria-current={isActive(it.href) ? "page" : undefined} className={`flex min-h-14 min-w-0 flex-1 flex-col items-center gap-1 px-1 py-2 ${isActive(it.href) ? "shadow-[inset_0_3px_0_#1F5BB0]" : ""}`}>
              <it.icon size={19} className={isActive(it.href) ? "text-white" : "text-[#C9D3E6]"} />
              <span className={`max-w-full truncate text-xs ${isActive(it.href) ? "font-semibold text-white" : "font-medium text-[#C9D3E6]"}`}>{it.short ?? it.label}</span>
            </Link>
          ))}
          <button
            type="button"
            ref={moreButtonRef}
            onClick={() => setMoreOpen(true)}
            aria-expanded={moreOpen}
            aria-haspopup="dialog"
            className={`flex min-h-14 min-w-0 flex-1 flex-col items-center gap-1 px-1 py-2 ${moreActive ? "shadow-[inset_0_3px_0_#1F5BB0]" : ""}`}
          >
            <MoreHorizontal size={19} className={moreActive ? "text-white" : "text-[#C9D3E6]"} />
            <span className={`text-xs ${moreActive ? "font-semibold text-white" : "font-medium text-[#C9D3E6]"}`}>More</span>
          </button>
        </nav>
      </div>

      {/* ---- "More" sheet (phone): every page, grouped, plus the account and Log out ---- */}
      {moreOpen && (
        <div ref={sheetRef} className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div aria-hidden="true" onClick={() => setMoreOpen(false)} className="absolute inset-0 bg-ink/40" />
          <div className="absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-2xl bg-white pb-[env(safe-area-inset-bottom)]">
            <div className="sticky top-0 flex items-center gap-3 border-b border-border bg-white px-4 py-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy text-xs font-semibold text-white">{initials}</div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink">{name}</p>
                <p className="truncate text-xs text-muted">{sub}</p>
              </div>
              <button type="button" onClick={() => setMoreOpen(false)} aria-label="Close menu" className="flex h-11 w-11 items-center justify-center rounded-full text-muted hover:bg-surface">
                <X size={18} />
              </button>
            </div>
            <div className="px-3 py-2">
              {groups.map((g, gi) => (
                <div key={g.name ?? gi} className="py-1.5">
                  {g.name && <p className="px-3 pb-1 text-xs font-medium text-muted">{g.name}</p>}
                  <div className="grid grid-cols-2 gap-1">
                    {g.items.map((it) => (
                      <Link
                        key={it.label}
                        href={it.href}
                        aria-current={isActive(it.href) ? "page" : undefined}
                        className={`flex min-h-11 min-w-0 items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium ${
                          isActive(it.href) ? "bg-navy-soft font-semibold text-navy" : "text-ink hover:bg-surface"
                        }`}
                      >
                        <it.icon size={16} className="shrink-0" />
                        {/* Wraps instead of cutting ("Rate your comp…", student review F7, 2026-12-13). */}
                        <span className="min-w-0 leading-snug">{it.label}</span>
                        {Boolean(it.badge) && !it.quietBadge && (
                          <span className="ml-auto flex h-4 min-w-4 items-center justify-center rounded-full bg-action px-1 text-[10px] font-bold text-white">{it.badge}</span>
                        )}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="border-t border-border px-4 py-3">
              {canSwitchRole && (
                <Link href="/account/choose-role" prefetch={false} className="mb-1 flex min-h-11 w-fit items-center gap-2.5 text-sm font-medium text-action">
                  <ArrowLeftRight size={16} /> Switch role
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="flex min-h-11 items-center gap-2.5 text-sm font-medium text-brand disabled:cursor-wait disabled:opacity-50"
              >
                <LogOut size={16} /> {isLoggingOut ? "Logging out..." : "Log out"}
              </button>
              {logoutError && <p className="mt-2 text-xs text-brand">{logoutError}</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
