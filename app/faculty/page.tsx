"use client";

import {
  LayoutDashboard,
  Users,
  MapPin,
  ClipboardList,
  FileBarChart2,
  User,
  Download,
  Plus,
  CalendarClock,
  Eye,
} from "lucide-react";
import { AppShell, type NavItem } from "@/components/layout/AppShell";
import { Card, StatCard } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { Bar } from "@/components/ui/Bar";
import { MapPanel } from "@/components/ui/MapPanel";
import { FACULTY, STATUS_TONE } from "@/lib/data";

const NAV: NavItem[] = [
  { label: "Dashboard", href: "/faculty", icon: LayoutDashboard, mobile: true },
  { label: "My Practicumers", href: "/faculty/students", icon: Users, mobile: true },
  { label: "Company Map", href: "/faculty/map", icon: MapPin, mobile: true },
  { label: "Visit Logs", href: "/faculty/logs", icon: ClipboardList },
  { label: "Reports & Analytics", href: "/faculty/reports", icon: FileBarChart2, mobile: true },
  { label: "Profile", href: "/faculty/profile", icon: User },
];

export default function FacultyDashboard() {
  return (
    <AppShell
      items={NAV}
      roleTag="Faculty Adviser Portal"
      title="Faculty Dashboard"
      name={FACULTY.name}
      sub={FACULTY.sub}
    >
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5">
        <StatCard label="Assigned Students" value="18" />
        <StatCard label="Pending Reports" value="4" hint="Due this week" />
        <StatCard label="Upcoming Visits" value="3" hint="Next: Jul 8" />
        <StatCard label="Completion Rate" value="76%" hint="+6% vs last term" />
      </div>

      <Card
        title="Faculty Supervision Management"
        action={<Pill tone="navy">18 practicumers</Pill>}
      >
        {/* header row: desktop only */}
        <div className="hidden md:grid grid-cols-12 text-xs font-medium px-3 pb-3 border-b border-border text-muted-light">
          <span className="col-span-3">Student</span>
          <span className="col-span-3">Company</span>
          <span className="col-span-2">Status</span>
          <span className="col-span-2">Progress</span>
          <span className="col-span-1">Last Report</span>
          <span className="col-span-1 text-right">Action</span>
        </div>
        {FACULTY.students.map((s) => (
          <div
            key={s.name}
            className="grid grid-cols-2 md:grid-cols-12 items-center gap-y-2 px-3 py-3.5 text-sm border-b border-border"
          >
            <span className="col-span-2 md:col-span-3 font-medium text-ink">
              {s.name}
            </span>
            <span className="col-span-2 md:col-span-3 text-xs text-muted">
              {s.company}
            </span>
            <span className="md:col-span-2">
              <Pill tone={STATUS_TONE[s.status]}>{s.status}</Pill>
            </span>
            <span className="md:col-span-2">
              <Bar value={s.progress} tone="navy" />
            </span>
            <span className="hidden md:block md:col-span-1 text-xs text-muted-light">
              {s.updated}
            </span>
            <span className="hidden md:flex md:col-span-1 justify-end">
              <Eye size={16} className="text-muted-light" />
            </span>
          </div>
        ))}
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <Card title="Embedded Company Location Map" className="lg:col-span-3">
          <MapPanel />
        </Card>

        <Card
          title="Reports Generation & Analytics"
          className="lg:col-span-2"
          action={
            <button className="text-xs font-semibold text-brand flex items-center gap-1">
              <Download size={13} /> Generate
            </button>
          }
        >
          <p className="text-xs text-muted-light mb-4">
            Completion status across all assigned practicumers.
          </p>
          <div className="space-y-3">
            {FACULTY.chart.map((row) => (
              <div key={row.label}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium text-ink">{row.label}</span>
                  <span className="text-muted-light">{row.value}%</span>
                </div>
                <Bar
                  value={row.value}
                  tone={
                    row.label === "Deployed"
                      ? "green"
                      : row.label === "Under Review"
                        ? "amber"
                        : "navy"
                  }
                />
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card
        title="Company Monitoring & Visit Observation Logs"
        action={
          <button className="text-xs font-semibold text-brand flex items-center gap-1">
            <Plus size={13} /> Add Log
          </button>
        }
      >
        <div className="space-y-4">
          {FACULTY.logs.map((l, i) => (
            <div key={i} className="pl-4 py-1 border-l-2 border-brand">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <CalendarClock size={13} className="text-muted-light" />
                <span className="text-xs font-semibold text-ink">
                  {l.date}
                </span>
                <span className="text-xs text-muted-light">
                  · {l.company}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-muted">{l.note}</p>
            </div>
          ))}
        </div>
      </Card>
    </AppShell>
  );
}
