"use client";

import {
  LayoutDashboard,
  Users,
  UserCog,
  Bell,
  ShieldCheck,
  User,
  ChevronDown,
  Plus,
  Download,
  CheckCircle2,
  Send,
  Eye,
} from "lucide-react";
import { AppShell, type NavItem } from "@/components/layout/AppShell";
import { Card, StatCard } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { Bar } from "@/components/ui/Bar";
import { MapPanel } from "@/components/ui/MapPanel";
import { COORDINATOR, STATUS_TONE } from "@/lib/data";

const NAV: NavItem[] = [
  { label: "Dashboard", href: "/coordinator", icon: LayoutDashboard, mobile: true },
  { label: "Students", href: "/coordinator/students", icon: Users, mobile: true },
  { label: "Faculty Assignment", href: "/coordinator/faculty", icon: UserCog, mobile: true },
  { label: "Notifications", href: "/coordinator/notifications", icon: Bell },
  { label: "Export Eligibility", href: "/coordinator/export", icon: ShieldCheck, mobile: true },
  { label: "Profile", href: "/coordinator/profile", icon: User },
];

const RECENT_NOTIFS = [
  {
    to: "All Faculty Advisers",
    msg: "Submit Q3 supervision reports by Jul 10.",
    time: "Yesterday",
  },
  {
    to: "BSIT-4A Students",
    msg: "Company alignment results are now available.",
    time: "2 days ago",
  },
];

export default function CoordinatorDashboard() {
  return (
    <AppShell
      items={NAV}
      roleTag="Coordinator Portal"
      title="Coordinator Dashboard"
      name={COORDINATOR.name}
      sub={COORDINATOR.sub}
    >
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5">
        <StatCard label="Total Students" value="164" />
        <StatCard label="Active Applications" value="41" hint="12 pending review" />
        <StatCard label="Deployed" value="98" hint="60% of cohort" />
        <StatCard label="Faculty Advisers" value="7" />
      </div>

      <Card
        title="Admin Dashboard & Student Monitoring"
        action={
          <div className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium border border-border">
            All Programs <ChevronDown size={13} className="text-muted-light" />
          </div>
        }
      >
        <div className="hidden md:grid grid-cols-12 text-xs font-medium px-3 pb-3 border-b border-border text-muted-light">
          <span className="col-span-3">Student</span>
          <span className="col-span-2">Status</span>
          <span className="col-span-3">Company</span>
          <span className="col-span-3">Adviser</span>
          <span className="col-span-1 text-right">Action</span>
        </div>
        {COORDINATOR.students.map((s) => (
          <div
            key={s.name}
            className="grid grid-cols-2 md:grid-cols-12 items-center gap-y-2 px-3 py-3.5 text-sm border-b border-border"
          >
            <span className="col-span-2 md:col-span-3 font-medium text-ink">
              {s.name}
            </span>
            <span className="md:col-span-2">
              <Pill tone={STATUS_TONE[s.status]}>{s.status}</Pill>
            </span>
            <span className="col-span-2 md:col-span-3 text-xs text-muted">
              {s.company}
            </span>
            <span className="hidden md:block md:col-span-3 text-xs text-muted">
              {s.adviser}
            </span>
            <span className="hidden md:flex md:col-span-1 justify-end">
              <Eye size={16} className="text-muted-light" />
            </span>
          </div>
        ))}
      </Card>

      <Card title="Embedded Company Location Map">
        <MapPanel />
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <Card
          title="Faculty Assignment Management"
          className="lg:col-span-3"
          action={
            <button className="text-xs font-semibold text-brand flex items-center gap-1">
              <Plus size={13} /> Assign
            </button>
          }
        >
          <div className="space-y-4">
            {COORDINATOR.faculty.map((f) => (
              <div key={f.name}>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="font-medium text-ink">{f.name}</span>
                  <span className="text-muted-light">
                    {f.load} / {f.cap} students
                  </span>
                </div>
                <Bar value={(f.load / f.cap) * 100} tone="navy" />
              </div>
            ))}
          </div>
        </Card>

        <Card
          title="Export Eligibility Management"
          className="lg:col-span-2"
          action={
            <button className="text-xs font-semibold text-brand flex items-center gap-1">
              <Download size={13} /> Export
            </button>
          }
        >
          <div className="space-y-3">
            {COORDINATOR.eligible.map((e) => (
              <div key={e.name} className="flex items-start gap-3">
                <CheckCircle2
                  size={16}
                  className={`mt-0.5 shrink-0 ${
                    e.req.startsWith("Pending")
                      ? "text-muted-light"
                      : "text-success"
                  }`}
                />
                <div>
                  <p className="text-xs font-medium text-ink">{e.name}</p>
                  <p
                    className={`text-[11px] ${
                      e.req.startsWith("Pending")
                        ? "text-warn"
                        : "text-muted-light"
                    }`}
                  >
                    {e.req}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card title="Notification Management">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-2">
            <label className="text-xs font-medium text-ink">
              Recipient group
            </label>
            <div className="flex items-center justify-between rounded-lg px-3 py-2.5 mt-1.5 mb-4 text-sm border border-border">
              <span className="text-ink">All practicum students</span>
              <ChevronDown size={14} className="text-muted-light" />
            </div>
            <label className="text-xs font-medium text-ink">Message</label>
            <textarea
              placeholder="Write a notification…"
              className="w-full rounded-lg px-3 py-2.5 mt-1.5 mb-4 text-sm outline-none h-24 resize-none border border-border"
            />
            <button className="text-white text-xs font-semibold px-4 py-2.5 rounded-full flex items-center gap-1.5 bg-brand">
              <Send size={13} /> Send Notification
            </button>
          </div>
          <div className="lg:col-span-3">
            <p className="text-xs font-medium text-muted-light mb-3">
              RECENTLY SENT
            </p>
            <div className="space-y-3">
              {RECENT_NOTIFS.map((n, i) => (
                <div key={i} className="rounded-lg p-3.5 bg-surface">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-ink">{n.to}</span>
                    <span className="text-muted-light">{n.time}</span>
                  </div>
                  <p className="text-xs text-muted">{n.msg}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>
    </AppShell>
  );
}
