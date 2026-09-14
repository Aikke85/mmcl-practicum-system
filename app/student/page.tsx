"use client";

import {
  LayoutDashboard,
  ClipboardCheck,
  Building2,
  ListChecks,
  MessageSquare,
  User,
  ChevronRight,
  MapPin,
} from "lucide-react";
import { AppShell, type NavItem } from "@/components/layout/AppShell";
import { Card, StatCard } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { Bar } from "@/components/ui/Bar";
import { STUDENT } from "@/lib/data";

const NAV: NavItem[] = [
  { label: "Dashboard", href: "/student", icon: LayoutDashboard, mobile: true },
  { label: "Skill Assessment", href: "/student/skills", icon: ClipboardCheck, mobile: true },
  { label: "Company Discovery", href: "/student/companies", icon: Building2, mobile: true },
  { label: "Application Tracker", href: "/student/tracker", icon: ListChecks },
  { label: "Messages", href: "/student/messages", icon: MessageSquare, badge: 2, mobile: true },
  { label: "Profile", href: "/student/profile", icon: User },
];

const NOTIF_TONE = {
  green: "bg-success-soft text-success",
  blue: "bg-info-soft text-info",
  amber: "bg-warn-soft text-warn",
} as const;

export default function StudentDashboard() {
  return (
    <AppShell
      items={NAV}
      roleTag="Student Portal"
      title="Student Dashboard"
      name={STUDENT.name}
      sub={STUDENT.sub}
    >
      <div className="bg-white border border-border rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-base font-semibold text-ink">
            Welcome back, Gian
          </p>
          <p className="text-sm text-muted mt-1">
            Your application is currently under review by your faculty
            adviser.
          </p>
        </div>
        <Pill tone="amber">Application In Progress</Pill>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
        <StatCard
          label="Skill Assessment Score"
          value="82%"
          hint="Above program average"
        />
        <StatCard
          label="Matched Companies"
          value="12"
          hint="3 new this week"
        />
        <StatCard
          label="Application Status"
          value="Under Review"
          hint="Updated 5h ago"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <Card
          title="Skill Assessment Module"
          className="lg:col-span-2"
          action={
            <button className="text-xs font-semibold text-brand">
              Retake
            </button>
          }
        >
          <p className="text-xs text-muted-light mb-5">
            Used as the basis for company alignment.
          </p>
          <div className="space-y-4">
            {STUDENT.skills.map((s) => (
              <div key={s.label}>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="font-medium text-ink">{s.label}</span>
                  <span className="text-muted-light">{s.value}%</span>
                </div>
                <Bar value={s.value} tone="red" />
              </div>
            ))}
          </div>
        </Card>

        <Card title="Application Tracker" className="lg:col-span-3">
          <div className="flex items-center justify-between mb-2">
            {STUDENT.steps.map((s, i) => (
              <div
                key={s}
                className="flex-1 flex flex-col items-center relative"
              >
                {i !== 0 && (
                  <div
                    style={{ top: 13 }}
                    className={`absolute h-0.5 -left-1/2 w-full -z-0 ${
                      i <= STUDENT.currentStep ? "bg-brand" : "bg-border"
                    }`}
                  />
                )}
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold z-10 border-2 ${
                    i <= STUDENT.currentStep
                      ? "bg-brand border-brand text-white"
                      : "bg-white border-border text-muted-light"
                  }`}
                >
                  {i + 1}
                </div>
                <span
                  className={`text-[10px] sm:text-[11px] font-medium mt-2 text-center ${
                    i <= STUDENT.currentStep ? "text-ink" : "text-muted-light"
                  }`}
                >
                  {s}
                </span>
              </div>
            ))}
          </div>
          <div className="rounded-lg p-4 mt-6 text-xs bg-surface">
            <span className="text-muted-light">Current stage:</span>{" "}
            <span className="font-medium text-ink">
              Being reviewed by Prof. Teodoro Revano.
            </span>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <Card title="Company Discovery & Alignment" className="lg:col-span-3">
          <div className="space-y-3">
            {STUDENT.companies.map((c) => (
              <div
                key={c.name}
                className="rounded-xl p-4 flex items-center justify-between border border-border"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-info-soft shrink-0">
                    <Building2 size={17} className="text-info" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink truncate">
                      {c.name}
                    </p>
                    <p className="text-xs text-muted">{c.industry}</p>
                    <div className="flex items-center gap-1 mt-1">
                      <MapPin size={11} className="text-muted-light" />
                      <span className="text-[11px] text-muted-light">
                        {c.loc} · {c.slots} slots open
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <Pill tone={c.match >= 90 ? "green" : "amber"}>
                    {c.match}% match
                  </Pill>
                  <ChevronRight size={16} className="text-muted-light" />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Messages & Notifications" className="lg:col-span-2">
          <div className="space-y-4">
            {STUDENT.notifs.map((n, i) => (
              <div key={i} className="flex items-start gap-3">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${NOTIF_TONE[n.tone]}`}
                >
                  <MessageSquare size={14} />
                </div>
                <div>
                  <p className="text-xs font-medium leading-snug text-ink">
                    {n.text}
                  </p>
                  <p className="text-[11px] text-muted-light mt-0.5">
                    {n.time}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
