"use client";

import { usePathname } from "next/navigation";
import {
  BookOpen,
  Building2,
  ClipboardCheck,
  ClipboardList,
  FileDown,
  FileSignature,
  FileText,
  HelpCircle,
  History,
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
    items: [
      { label: "Dashboard", href: "/student", icon: LayoutDashboard, mobile: true, short: "Home" },
      { label: "Skill Assessment", href: "/student/assessment", icon: ClipboardCheck, group: "Placement" },
      { label: "Companies", href: "/student/companies", icon: Building2, group: "Placement", mobile: true },
      { label: "Endorsements", href: "/student/endorsements", icon: FileSignature, group: "Placement" },
      { label: "Requirements", href: "/student/requirements", icon: ListChecks, group: "Practicum", mobile: true },
      { label: "Weekly Reports", href: "/student/reports", icon: BookOpen, group: "Practicum", mobile: true, short: "Reports" },
      { label: "Host Evaluation", href: "/student/evaluation", icon: Star, group: "Practicum" },
      { label: "Profile", href: "/student/profile", icon: User, group: "Account" },
      { label: "Messages", href: "/messages", icon: MessageSquare, group: "Support" },
      { label: "FAQ", href: "/faq", icon: HelpCircle, group: "Support" },
    ],
  },
  faculty: {
    tag: "Practicum Adviser Portal",
    items: [
      { label: "My Students", href: "/faculty", icon: Users, mobile: true, short: "Students" },
      { label: "Visit Logs", href: "/faculty/visits", icon: MapPin, group: "Supervision", mobile: true, short: "Visits" },
      { label: "Announcements", href: "/faculty/announcements", icon: Megaphone, group: "Supervision", mobile: true },
      { label: "Messages", href: "/messages", icon: MessageSquare, group: "Support" },
      { label: "FAQ", href: "/faq", icon: HelpCircle, group: "Support" },
    ],
  },
  coordinator: {
    tag: "Practicum Coordinator Portal",
    items: [
      { label: "Dashboard", href: "/coordinator", icon: LayoutDashboard, mobile: true, short: "Home" },
      { label: "Students", href: "/coordinator/students", icon: Users, group: "Students", mobile: true },
      { label: "Endorsements", href: "/coordinator/endorsements", icon: FileSignature, group: "Students" },
      { label: "Requirements", href: "/coordinator/requirements", icon: ClipboardList, group: "Students" },
      { label: "Faculty Assignment", href: "/coordinator/faculty", icon: UserCog, group: "Students", mobile: true, short: "Faculty" },
      { label: "Announcements", href: "/coordinator/notifications", icon: Megaphone, group: "Communication" },
      { label: "Messages", href: "/messages", icon: MessageSquare, group: "Communication" },
      { label: "SIP Report", href: "/coordinator/export", icon: FileDown, group: "Reports", mobile: true },
      { label: "Reports", href: "/coordinator/reports", icon: BarChart3, group: "Reports" },
      { label: "Accounts", href: "/coordinator/accounts", icon: User, group: "Administration" },
      { label: "Checklist and documents", href: "/coordinator/checklist", icon: ListChecks, group: "Administration", short: "Checklist" },
      { label: "Audit Log", href: "/coordinator/audit", icon: History, group: "Administration" },
      { label: "FAQ", href: "/faq", icon: HelpCircle, group: "Support" },
    ],
  },
  hte: {
    tag: "Company Supervisor Portal",
    items: [
      { label: "My Trainees", href: "/hte", icon: Users, short: "Trainees" },
      { label: "Messages", href: "/messages", icon: MessageSquare, group: "Support" },
      { label: "FAQ", href: "/faq", icon: HelpCircle, group: "Support" },
    ],
  },
  // Office for Strategic Partnerships and Global Engagement: partner companies, MOAs and postings.
  ospge: {
    tag: "OSPGE Portal",
    items: [
      { label: "MOA", href: "/coordinator/moa", icon: FileText, mobile: true },
      { label: "Companies", href: "/coordinator/companies", icon: Building2, group: "Partners", mobile: true },
      { label: "Postings", href: "/coordinator/postings", icon: Briefcase, group: "Partners", mobile: true },
      { label: "Messages", href: "/messages", icon: MessageSquare, group: "Support" },
      { label: "FAQ", href: "/faq", icon: HelpCircle, group: "Support" },
    ],
  },
};

export function RoleShell({
  role,
  name,
  sub,
  unread,
  children,
}: {
  role: Role;
  name: string;
  sub: string;
  unread: number;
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
                : [it],
          ),
        }
      : NAV[role];
  const shown = MESSAGING_ENABLED ? items : items.filter((it) => it.href !== "/messages");
  const withBadges = shown.map((it) => (it.href === items[0].href && unread ? { ...it, badge: unread } : it));
  const current =
    [...items].sort((a, b) => b.href.length - a.href.length).find((it) => pathname === it.href || pathname.startsWith(`${it.href}/`)) ??
    items[0];

  return (
    <AppShell items={withBadges} roleTag={tag} title={current.label} name={name} sub={sub}>
      {children}
    </AppShell>
  );
}
