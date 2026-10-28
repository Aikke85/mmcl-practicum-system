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
      { label: "Dashboard", href: "/student", icon: LayoutDashboard },
      { label: "Skill Assessment", href: "/student/assessment", icon: ClipboardCheck },
      { label: "Companies", href: "/student/companies", icon: Building2 },
      { label: "Endorsements", href: "/student/endorsements", icon: FileSignature },
      { label: "Requirements", href: "/student/requirements", icon: ListChecks },
      { label: "Weekly Reports", href: "/student/reports", icon: BookOpen },
      { label: "Host Evaluation", href: "/student/evaluation", icon: Star },
      { label: "Messages", href: "/messages", icon: MessageSquare },
      { label: "Profile", href: "/student/profile", icon: User },
      { label: "FAQ", href: "/faq", icon: HelpCircle },
    ],
  },
  faculty: {
    tag: "Faculty Adviser Portal",
    items: [
      { label: "My Students", href: "/faculty", icon: Users },
      { label: "Visit Logs", href: "/faculty/visits", icon: MapPin },
      { label: "Announcements", href: "/faculty/announcements", icon: Megaphone },
      { label: "Messages", href: "/messages", icon: MessageSquare },
      { label: "FAQ", href: "/faq", icon: HelpCircle },
    ],
  },
  coordinator: {
    tag: "Coordinator Portal",
    items: [
      { label: "Dashboard", href: "/coordinator", icon: LayoutDashboard },
      { label: "Students", href: "/coordinator/students", icon: Users },
      { label: "Endorsements", href: "/coordinator/endorsements", icon: FileSignature },
      { label: "Requirements", href: "/coordinator/requirements", icon: ClipboardList },
      { label: "Faculty Assignment", href: "/coordinator/faculty", icon: UserCog },
      { label: "Companies", href: "/coordinator/companies", icon: Building2 },
      { label: "Postings", href: "/coordinator/postings", icon: Briefcase },
      { label: "Accounts", href: "/coordinator/accounts", icon: User },
      { label: "Notifications", href: "/coordinator/notifications", icon: Bell },
      { label: "SIP Report", href: "/coordinator/export", icon: FileDown },
      { label: "Reports", href: "/coordinator/reports", icon: BarChart3 },
      { label: "Settings", href: "/coordinator/settings", icon: Settings },
      { label: "Audit Log", href: "/coordinator/audit", icon: History },
      { label: "Messages", href: "/messages", icon: MessageSquare },
      { label: "FAQ", href: "/faq", icon: HelpCircle },
    ],
  },
  hte: {
    tag: "HTE Supervisor Portal",
    items: [
      { label: "My Trainees", href: "/hte", icon: Users },
      { label: "Messages", href: "/messages", icon: MessageSquare },
      { label: "FAQ", href: "/faq", icon: HelpCircle },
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
      ? { tag: "Admin Portal", items: NAV.coordinator.items.flatMap((it) => (it.href === "/coordinator/companies" ? [it, { label: "MOA", href: "/coordinator/moa", icon: FileText }] : [it])) }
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
