"use client";

import { usePathname } from "next/navigation";
import type { BellItem } from "@/components/layout/NotificationBell";
import {
  UserCheck,
  BookOpen,
  Building2,
  ClipboardCheck,
  ClipboardList,
  FileDown,
  FileSignature,
  FileText,
  GraduationCap,
  HelpCircle,
  History,
  Layers,
  LayoutDashboard,
  ListChecks,
  MapPin,
  Megaphone,
  MessageSquare,
  Settings,
  Star,
  User,
  UserCog,
  Users,
  Briefcase,
  BarChart3,
} from "lucide-react";
import { AppShell, type NavItem } from "@/components/layout/AppShell";
import { MESSAGING_ENABLED } from "@/lib/constants";
import type { Role } from "@/lib/types";

const NAV: Record<Exclude<Role, "admin">, { tag: string; items: NavItem[] }> = {
  student: {
    tag: "Student Intern Portal",
    // Grouped by practicum stage (UX pass 2026-11-16). studentItems() reorders it once the student is placed.
    items: [
      { label: "Home", href: "/student", icon: LayoutDashboard, mobile: true },
      { label: "Skill Assessment", href: "/student/assessment", icon: ClipboardCheck, group: "Before placement" },
      { label: "Companies", href: "/student/companies", icon: Building2, group: "Before placement", mobile: true },
      { label: "Endorsements", href: "/student/endorsements", icon: FileSignature, group: "Before placement" },
      { label: "Requirements", href: "/student/requirements", icon: ListChecks, group: "During practicum", mobile: true, short: "Docs" },
      { label: "Time & Journal", href: "/student/reports", icon: BookOpen, group: "During practicum", mobile: true, short: "Time" },
      { label: "Rate your company", href: "/student/evaluation", icon: Star, group: "After" },
      { label: "Profile", href: "/student/profile", icon: User, group: "Account" },
      { label: "Messages", href: "/messages", icon: MessageSquare, group: "Account" },
      { label: "FAQ", href: "/faq", icon: HelpCircle, group: "Account" },
    ],
  },
  faculty: {
    tag: "Practicum Adviser Portal",
    items: [
      { label: "My Students", href: "/faculty", icon: Users, mobile: true, short: "Students" },
      { label: "Visit Logs", href: "/faculty/visits", icon: MapPin, group: "Supervision", mobile: true, short: "Visits" },
      { label: "Announcements", href: "/faculty/announcements", icon: Megaphone, group: "Supervision", mobile: true, short: "Announce" },
      { label: "Forms", href: "/faculty/forms", icon: FileDown, group: "Supervision" },
      { label: "Profile", href: "/profile", icon: User, group: "Support" },
      { label: "Messages", href: "/messages", icon: MessageSquare, group: "Support" },
      { label: "FAQ", href: "/faq", icon: HelpCircle, group: "Support" },
    ],
  },
  coordinator: {
    tag: "Practicum Coordinator Portal",
    items: [
      { label: "Dashboard", href: "/coordinator", icon: LayoutDashboard, mobile: true, short: "Home" },
      { label: "Students", href: "/coordinator/students", icon: Users, group: "Students", mobile: true },
      { label: "Sections", href: "/coordinator/sections", icon: Layers, group: "Students" },
      { label: "Endorsements", href: "/coordinator/endorsements", icon: FileSignature, group: "Students" },
      { label: "Requirements", href: "/coordinator/requirements", icon: ClipboardList, group: "Students" },
      { label: "Grade sheet", href: "/coordinator/grades", icon: GraduationCap, group: "Students", short: "Grades" },
      { label: "Faculty Assignment", href: "/coordinator/faculty", icon: UserCog, group: "Students", mobile: true, short: "Faculty" },
      // Read-only view of the OSPGE's list (2026-11-21); admins get the editable Companies and MOA pages instead.
      { label: "Partner companies", href: "/coordinator/partners", icon: Building2, group: "Partners", short: "Partners" },
      { label: "Announcements", href: "/coordinator/notifications", icon: Megaphone, group: "Communication" },
      { label: "Messages", href: "/messages", icon: MessageSquare, group: "Communication" },
      { label: "SIP Report", href: "/coordinator/export", icon: FileDown, group: "Reports", mobile: true, short: "SIP" },
      { label: "Reports", href: "/coordinator/reports", icon: BarChart3, group: "Reports" },
      { label: "Accounts", href: "/coordinator/accounts", icon: User, group: "Administration" },
      { label: "Access requests", href: "/coordinator/access", icon: UserCheck, group: "Administration" },
      { label: "Checklist and documents", href: "/coordinator/checklist", icon: ListChecks, group: "Administration", short: "Checklist" },
      { label: "Audit Log", href: "/coordinator/audit", icon: History, group: "Administration" },
      { label: "Profile", href: "/profile", icon: User, group: "Support" },
      { label: "FAQ", href: "/faq", icon: HelpCircle, group: "Support" },
    ],
  },
  hte: {
    tag: "Company Supervisor Portal",
    items: [
      { label: "My Trainees", href: "/hte", icon: Users, short: "Trainees" },
      { label: "Announcements", href: "/hte/announcements", icon: Megaphone, short: "Announce" },
      { label: "Profile", href: "/profile", icon: User, group: "Support" },
      { label: "Messages", href: "/messages", icon: MessageSquare, group: "Support" },
      { label: "FAQ", href: "/faq", icon: HelpCircle, group: "Support" },
    ],
  },
  // Office for Strategic Partnerships and Global Engagement: partner companies, MOAs and postings.
  ospge: {
    tag: "OSPGE Portal",
    items: [
      { label: "Memorandum of Agreement", href: "/coordinator/moa", icon: FileText, mobile: true, short: "Agreements" },
      { label: "Companies", href: "/coordinator/companies", icon: Building2, group: "Partners", mobile: true },
      { label: "Company ratings", href: "/coordinator/companies/ratings", icon: Star, group: "Partners" },
      { label: "Postings", href: "/coordinator/postings", icon: Briefcase, group: "Partners", mobile: true },
      { label: "Profile", href: "/profile", icon: User, group: "Support" },
      { label: "Messages", href: "/messages", icon: MessageSquare, group: "Support" },
      { label: "FAQ", href: "/faq", icon: HelpCircle, group: "Support" },
    ],
  },
};

/**
 * Student menu. Before placement it follows the practicum order. Once placed, the pages used
 * every week come first and "Before placement" moves down; the phone tabs swap Companies for Profile.
 */
function studentItems(placed: boolean): NavItem[] {
  const all = NAV.student.items;
  if (!placed) return all;
  const order = [undefined, "During practicum", "After", "Before placement", "Account"];
  return [...all]
    .sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group))
    .map((it) => (it.href === "/student/companies" ? { ...it, mobile: false } : it.href === "/student/profile" ? { ...it, mobile: true } : it));
}

export function RoleShell({
  role,
  name,
  sub,
  unread,
  placed = false,
  bellItems,
  canSwitchRole = false,
  children,
}: {
  role: Role;
  name: string;
  sub: string;
  unread: number;
  /** Student only: placed with a company this term. */
  placed?: boolean;
  /** Student only: unread notices for the bell's pop-up. */
  bellItems?: BellItem[];
  /** The person has more than one active role. */
  canSwitchRole?: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  // Admins use the coordinator portal with every program in scope. Partner companies,
  // postings and MOAs are the OSPGE's job (formerly OEP), not the coordinator's (owner
  // decision 2026-11-10); admins keep those pages as a backup, inserted after Faculty Assignment.
  const { tag, items } =
    role === "admin"
      ? {
          tag: "Admin Portal",
          items: NAV.coordinator.items.flatMap((it) =>
            it.href === "/coordinator/faculty"
              ? [it, ...NAV.ospge.items.filter((o) => o.href.startsWith("/coordinator/")).map((o) => ({ ...o, group: "Companies", mobile: false }))]
              : it.href === "/coordinator/checklist"
                ? [{ label: "Settings", href: "/coordinator/settings", icon: Settings, group: "Administration" }]
                : it.href === "/coordinator/partners"
                  ? []
                  : [it],
          ),
        }
      : role === "student"
        ? { tag: NAV.student.tag, items: studentItems(placed) }
        : NAV[role];
  const shown = MESSAGING_ENABLED ? items : items.filter((it) => it.href !== "/messages");
  // Every role sees the unread count once, on the bell, not again on the home menu item
  // (students 2026-12-12; staff XF1, 2026-12-14: it sat beside the page's own waiting count).
  const withBadges = shown.map((it) => (it.href === items[0].href && unread ? { ...it, badge: unread, quietBadge: true } : it));
  const current =
    [...items].sort((a, b) => b.href.length - a.href.length).find((it) => pathname === it.href || pathname.startsWith(`${it.href}/`)) ??
    items[0];

  return (
    <AppShell items={withBadges} roleTag={tag} title={pathname === "/student/updates" || pathname === "/faculty/updates" || pathname === "/hte/updates" || pathname === "/coordinator/updates" ? "Updates" : current.label} name={name} sub={sub} bellItems={bellItems} canSwitchRole={canSwitchRole}>
      {children}
    </AppShell>
  );
}
