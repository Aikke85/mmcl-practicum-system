"use client";

import { useMemo, useState } from "react";
import {
  LayoutDashboard,
  Users,
  UserCog,
  Bell,
  ClipboardCheck,
  ShieldCheck,
  FileText,
  BadgeCheck,
  MapPin,
  Briefcase,
  Activity,
  BarChart3,
  Award,
  Search,
} from "lucide-react";
import { AppShell, type NavItem } from "@/components/layout/AppShell";
import { Card, StatCard } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { Bar } from "@/components/ui/Bar";
import { COORDINATOR } from "@/lib/data";
import {
  COORDINATOR_MOCK_FACULTY_ADVISERS,
  COORDINATOR_MOCK_COMPANY_LOCATIONS,
  COORDINATOR_MOCK_STAGES,
  COORDINATOR_MOCK_STUDENTS,
} from "@/lib/coordinator-mock-data";

const NAV: NavItem[] = [
  { label: "Dashboard", href: "/coordinator", icon: LayoutDashboard, mobile: true },
  { label: "Students", href: "/coordinator/students", icon: Users, mobile: true },
  { label: "Requirements", href: "/coordinator/requirements", icon: ClipboardCheck },
  { label: "Faculty Assignment", href: "/coordinator/faculty", icon: UserCog, mobile: true },
  { label: "Notifications", href: "/coordinator/notifications", icon: Bell },
  { label: "Export Eligibility", href: "/coordinator/export", icon: ShieldCheck, mobile: true },
];

const WORKFLOW = [
  { label: "Application", tone: "navy" as const, iconTone: "bg-navy-soft text-navy", icon: FileText },
  { label: "Requirements", tone: "amber" as const, iconTone: "bg-warn-soft text-warn", icon: ClipboardCheck },
  { label: "Endorsement", tone: "navy" as const, iconTone: "bg-navy-soft text-navy", icon: BadgeCheck },
  { label: "Placement", tone: "red" as const, iconTone: "bg-brand-soft text-brand", icon: MapPin },
  { label: "Deployment", tone: "green" as const, iconTone: "bg-success-soft text-success", icon: Briefcase },
  { label: "Monitoring", tone: "navy" as const, iconTone: "bg-info-soft text-info", icon: Activity },
  { label: "Evaluation", tone: "amber" as const, iconTone: "bg-warn-soft text-warn", icon: BarChart3 },
  { label: "Completion", tone: "green" as const, iconTone: "bg-success-soft text-success", icon: Award },
];

export default function CoordinatorDashboard() {
  const [companyQuery, setCompanyQuery] = useState("");
  const [selectedCompany, setSelectedCompany] = useState(COORDINATOR_MOCK_STUDENTS[0].company);
  const totalStudents = COORDINATOR_MOCK_STUDENTS.length;
  const workflowCounts = COORDINATOR_MOCK_STAGES.map((stage) => ({
    stage,
    count: COORDINATOR_MOCK_STUDENTS.filter((student) => student.stage === stage).length,
  }));
  const activeApplications = COORDINATOR_MOCK_STUDENTS.filter((student) =>
    ["Application", "Requirements", "Endorsement", "Placement"].includes(student.stage),
  ).length;
  const deployedStudents = COORDINATOR_MOCK_STUDENTS.filter((student) =>
    ["Deployment", "Monitoring", "Evaluation", "Completion"].includes(student.stage),
  ).length;
  const companies = useMemo(() => Array.from(new Set(COORDINATOR_MOCK_STUDENTS.map((student) => student.company))), []);
  const filteredCompanies = companies.filter((company) => company.toLowerCase().includes(companyQuery.toLowerCase()));
  const companyStudents = COORDINATOR_MOCK_STUDENTS.filter((student) => student.company === selectedCompany);
  const selectedCompanyLocation = COORDINATOR_MOCK_COMPANY_LOCATIONS[selectedCompany] ?? "Location not recorded";
  const placementSummary = ["Deployment", "Monitoring", "Evaluation", "Completion"].map((stage) => ({
    stage,
    count: companyStudents.filter((student) => student.stage === stage).length,
  }));
  const adviserRows = COORDINATOR_MOCK_FACULTY_ADVISERS.map((adviser) => {
    const assigned = COORDINATOR_MOCK_STUDENTS.filter((student) => student.adviser === adviser);
    const completedSupervision = assigned.filter((student) => student.monitoringStatus === "Complete").length;
    const pendingReports = assigned.filter((student) => ["Monitoring", "Evaluation"].includes(student.stage)).length;
    return { adviser, assigned: assigned.length, completedSupervision, pendingReports };
  });

  return (
    <AppShell
      items={NAV}
      roleTag="Coordinator Portal"
      title="Student and Faculty Monitoring"
      name={COORDINATOR.name}
      sub={COORDINATOR.sub}
    >
      <p className="text-sm font-semibold text-ink">Program Overview</p>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5">
        <StatCard label="Total Students" value={String(totalStudents)} />
        <StatCard label="Active Applications" value={String(activeApplications)} hint="Application through placement" />
        <StatCard label="Currently Deployed" value={String(deployedStudents)} hint={`${Math.round((deployedStudents / totalStudents) * 100)}% of cohort`} />
        <StatCard label="Faculty Advisers" value={String(COORDINATOR_MOCK_FACULTY_ADVISERS.length)} />
      </div>

      <Card title="Practicum lifecycle" action={<Pill tone="navy">AY 2026-2027</Pill>}>
        <div className="space-y-4">
          {WORKFLOW.map((step, index) => {
            const count = workflowCounts[index].count;
            const percentage = Math.round((count / totalStudents) * 100);
            return (
              <div key={step.label} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
                <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${step.iconTone}`}>
                  <step.icon size={17} aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="mb-1.5 flex items-center justify-between gap-3">
                    <span className="text-sm font-medium text-ink">{step.label}</span>
                    <span className="shrink-0 text-xs text-muted">{count} / {totalStudents}</span>
                  </div>
                  <Bar value={percentage} tone={step.tone} />
                </div>
                <span className="w-10 text-right text-xs font-semibold text-muted">{percentage}%</span>
              </div>
            );
          })}
        </div>
      </Card>

      <Card title="Faculty Adviser supervision">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="border-b border-border text-xs font-medium text-muted-light">
              <tr>
                <th className="px-3 pb-3 font-medium">Faculty Adviser</th>
                <th className="px-3 pb-3 font-medium">Students Assigned</th>
                <th className="px-3 pb-3 font-medium">Pending Reports</th>
              </tr>
            </thead>
            <tbody>
              {adviserRows.map((row) => (
                <tr key={row.adviser} className="border-b border-border last:border-b-0">
                  <td className="px-3 py-4 font-medium text-ink">{row.adviser}</td>
                  <td className="px-3 py-4 text-muted" title="Completed supervision records / total assigned students">
                    {row.completedSupervision}/{row.assigned}
                  </td>
                  <td className="px-3 py-4 text-muted">{row.pendingReports}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Host Training Establishments">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(220px,0.8fr)_minmax(0,1.2fr)]">
          <div>
            <label className="relative block">
              <span className="sr-only">Search host training establishments</span>
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-light" />
              <input
                value={companyQuery}
                onChange={(event) => setCompanyQuery(event.target.value)}
                placeholder="Search companies"
                className="h-10 w-full rounded-[10px] border border-border bg-white pl-9 pr-3 text-sm text-ink outline-none focus:border-brand"
              />
            </label>
            <div className="mt-3 space-y-2">
              {filteredCompanies.map((company) => {
                const count = COORDINATOR_MOCK_STUDENTS.filter((student) => student.company === company).length;
                return (
                  <button
                    key={company}
                    type="button"
                    onClick={() => setSelectedCompany(company)}
                    className={`w-full rounded-xl border p-3 text-left ${selectedCompany === company ? "border-brand bg-brand-soft" : "border-border bg-white hover:border-brand/40"}`}
                  >
                    <p className="text-sm font-semibold text-ink">{company}</p>
                    <p className="mt-1 text-xs text-muted">{COORDINATOR_MOCK_COMPANY_LOCATIONS[company] ?? "Location not recorded"}</p>
                    <p className="mt-1 text-xs text-muted">{count} assigned students</p>
                  </button>
                );
              })}
              {filteredCompanies.length === 0 && <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted">No host establishments found.</p>}
            </div>
          </div>
          <div className="rounded-xl border border-border bg-surface p-4 sm:p-5">
            <div className="border-b border-border pb-4">
              <p className="text-sm font-semibold text-ink">Company Information</p>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-medium text-muted-light">Company name</p>
                  <p className="mt-1 text-sm font-semibold text-ink">{selectedCompany}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-light">Location</p>
                  <p className="mt-1 text-sm text-muted">{selectedCompanyLocation}</p>
                </div>
              </div>
            </div>
            <div className="mt-5 border-b border-border pb-5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-ink">Placement Summary</p>
                <span className="text-xs text-muted">{companyStudents.length} total assigned</span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {placementSummary.map((item) => (
                  <div key={item.stage} className="rounded-lg border border-border bg-white px-3 py-2.5">
                    <p className="text-[11px] text-muted">{item.stage}</p>
                    <p className="mt-1 text-lg font-semibold text-ink">{item.count}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-5">
              <div className="flex items-center justify-between gap-3">
                <h4 className="text-sm font-semibold text-ink">Students Assigned</h4>
                <span className="text-xs text-muted">{companyStudents.length} students</span>
              </div>
              {companyStudents.length > 0 ? (
                <div className="mt-3 space-y-2">
                  {companyStudents.map((student) => (
                    <div key={student.id} className="flex items-center justify-between gap-3 rounded-lg border border-border bg-white px-3 py-2.5">
                      <span className="text-sm font-medium text-ink">{student.name}</span>
                      <span className="shrink-0 text-xs text-muted">{student.stage}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-3 rounded-lg border border-dashed border-border px-3 py-5 text-sm text-muted">No students are assigned to this establishment.</p>
              )}
            </div>
          </div>
        </div>
      </Card>
    </AppShell>
  );
}
