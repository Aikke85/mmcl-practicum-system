"use client";

import { usePathname } from "next/navigation";
import {
  Bell,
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
import type { Role } from "@/lib/types";

const NAV: Record<Exclude<Role, "admin">, { tag: string; items: NavItem[] }> = {
  student: {
    tag: "Student Portal",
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
    tag: "Faculty Adviser Portal",
    items: [
      { label: "My Students", href: "/faculty", icon: Users, mobile: true, short: "Students" },
      { label: "Visit Logs", href: "/faculty/visits", icon: MapPin, group: "Supervision", mobile: true, short: "Visits" },
      { label: "Announcements", href: "/faculty/announcements", icon: Megaphone, group: "Supervision", mobile: true },
      { label: "Messages", href: "/messages", icon: MessageSquare, group: "Support" },
      { label: "FAQ", href: "/faq", icon: HelpCircle, group: "Support" },
    ],
  },
  coordinator: {
    tag: "Coordinator Portal",
    items: [
      { label: "Dashboard", href: "/coordinator", icon: LayoutDashboard, mobile: true, short: "Home" },
      { label: "Students", href: "/coordinator/students", icon: Users, group: "Students", mobile: true },
      { label: "Endorsements", href: "/coordinator/endorsements", icon: FileSignature, group: "Students" },
      { label: "Requirements", href: "/coordinator/requirements", icon: ClipboardList, group: "Students" },
      { label: "Faculty Assignment", href: "/coordinator/faculty", icon: UserCog, group: "Students", mobile: true, short: "Faculty" },
      { label: "Companies", href: "/coordinator/companies", icon: Building2, group: "Companies" },
      { label: "Postings", href: "/coordinator/postings", icon: Briefcase, group: "Companies" },
      { label: "Notifications", href: "/coordinator/notifications", icon: Bell, group: "Communication" },
      { label: "Messages", href: "/messages", icon: MessageSquare, group: "Communication" },
      { label: "SIP Report", href: "/coordinator/export", icon: FileDown, group: "Reports", mobile: true, short: "Export" },
      { label: "Reports", href: "/coordinator/reports", icon: BarChart3, group: "Reports" },
      { label: "Accounts", href: "/coordinator/accounts", icon: User, group: "Administration" },
      { label: "Settings", href: "/coordinator/settings", icon: Settings, group: "Administration" },
      { label: "Audit Log", href: "/coordinator/audit", icon: History, group: "Administration" },
      { label: "FAQ", href: "/faq", icon: HelpCircle, group: "Support" },
    ],
  },
  hte: {
    tag: "HTE Supervisor Portal",
    items: [
      { label: "My Trainees", href: "/hte", icon: Users, short: "Trainees" },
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
  // Admins use the coordinator portal with every program in scope.
  // The MOA page is the OEP's function, given to admins only.
  const { tag, items } =
    role === "admin"
      ? { tag: "Admin Portal", items: NAV.coordinator.items.flatMap((it) => (it.href === "/coordinator/companies" ? [it, { label: "MOA", href: "/coordinator/moa", icon: FileText, group: "Companies" }] : [it])) }
      : NAV[role];
  const withBadges = items.map((it) => (it.href === items[0].href && unread ? { ...it, badge: unread } : it));
  const current =
    [...items].sort((a, b) => b.href.length - a.href.length).find((it) => pathname === it.href || pathname.startsWith(`${it.href}/`)) ??
    items[0];

  return (
    <AppShell items={withBadges} roleTag={tag} title={current.label} name={name} sub={sub}>
      {children}
    </AppShell>
  );
}
