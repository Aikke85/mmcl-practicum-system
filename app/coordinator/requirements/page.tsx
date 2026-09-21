"use client";

import { useMemo, useState } from "react";
import {
  Bell,
  Check,
  ClipboardCheck,
  Eye,
  FileText,
  LayoutDashboard,
  Search,
  ShieldCheck,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { AppShell, type NavItem } from "@/components/layout/AppShell";
import { Card } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { COORDINATOR } from "@/lib/data";
import { STUDENT_RECORDS, type StudentRecord } from "@/app/coordinator/students/student-data";

type RequirementStatus = "Verified" | "Pending" | "Not submitted";
type RequirementRow = {
  id: string;
  student: StudentRecord;
  requirement: string;
  status: RequirementStatus;
  submitted: string;
};

const NAV: NavItem[] = [
  { label: "Dashboard", href: "/coordinator", icon: LayoutDashboard, mobile: true },
  { label: "Students", href: "/coordinator/students", icon: Users, mobile: true },
  { label: "Requirements", href: "/coordinator/requirements", icon: ClipboardCheck },
  { label: "Faculty Assignment", href: "/coordinator/faculty", icon: UserCog, mobile: true },
  { label: "Notifications", href: "/coordinator/notifications", icon: Bell },
  { label: "Export Eligibility", href: "/coordinator/export", icon: ShieldCheck, mobile: true },
];

const STATUS_OPTIONS = ["All statuses", "Verified", "Pending", "Not submitted"] as const;
const YEAR_OPTIONS = ["All academic years", "AY 2026-2027"] as const;
const SUBMITTED_DATE = "Not recorded";

function requirementRows() {
  return STUDENT_RECORDS.flatMap((student) =>
    student.requirements.map((requirement, index) => ({
      id: `${student.id}-${index}`,
      student,
      requirement: requirement.name,
      status: requirement.status,
      submitted: SUBMITTED_DATE,
    })),
  );
}

function statusTone(status: RequirementStatus) {
  if (status === "Verified") return "green" as const;
  if (status === "Pending") return "amber" as const;
  return "neutral" as const;
}

function statusLabel(status: RequirementStatus) {
  return status === "Pending" ? "Needs Review" : status;
}

function SummaryCard({
  label,
  value,
  hint,
  active,
  onClick,
}: {
  label: string;
  value: string;
  hint: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-2xl border p-4 text-left transition-colors sm:p-5 ${
        active ? "border-brand bg-brand-soft" : "border-border bg-white hover:border-brand/40"
      }`}
    >
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className="mb-1 mt-2 text-xl font-semibold text-ink sm:text-2xl">{value}</p>
      <p className="text-xs text-muted-light">{hint}</p>
    </button>
  );
}

function RequirementReview({
  row,
  onClose,
}: {
  row: RequirementRow;
  onClose: () => void;
}) {
  const [notice, setNotice] = useState("");

  function showPrototypeNotice(action: string) {
    setNotice(`${action} is a UI-only prototype action. No database record was changed.`);
  }

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-ink/20 p-0 sm:items-center sm:p-6">
      <div className="max-h-[90vh] w-full overflow-y-auto rounded-t-2xl border border-border bg-white p-5 shadow-sm sm:max-w-2xl sm:rounded-2xl sm:p-6">
        <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
          <div>
            <p className="text-sm font-medium text-brand">Requirement Review</p>
            <h2 className="mt-1 text-xl font-semibold text-ink">{row.requirement}</h2>
          </div>
          <button onClick={onClose} aria-label="Close requirement review" className="rounded-lg p-2 text-muted-light hover:bg-surface hover:text-ink">
            <X size={18} />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs text-muted-light">Student</p>
            <p className="mt-1 text-sm font-medium text-ink">{row.student.name}</p>
          </div>
          <div>
            <p className="text-xs text-muted-light">Student Number</p>
            <p className="mt-1 text-sm font-medium text-ink">{row.student.studentNumber}</p>
          </div>
          <div>
            <p className="text-xs text-muted-light">Program / Section</p>
            <p className="mt-1 text-sm font-medium text-ink">{row.student.program} · {row.student.section}</p>
          </div>
          <div>
            <p className="text-xs text-muted-light">Submission date</p>
            <p className="mt-1 text-sm font-medium text-ink">{row.submitted}</p>
          </div>
        </div>

        <div className="mt-5 rounded-xl border border-border bg-surface p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-brand"><FileText size={19} /></div>
            <div>
              <p className="text-sm font-semibold text-ink">Document preview</p>
              <p className="mt-1 text-xs text-muted">No document file is attached in the current mock data.</p>
            </div>
          </div>
          <div className="mt-5 flex h-28 items-center justify-center rounded-lg border border-dashed border-border bg-white text-xs text-muted-light">
            Preview unavailable
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs text-muted-light">Current status</p>
            <div className="mt-1"><Pill tone={statusTone(row.status)}>{statusLabel(row.status)}</Pill></div>
          </div>
          <div className="flex gap-2">
            <button onClick={() => showPrototypeNotice("Request Revision")} className="rounded-[10px] border border-border px-3 py-2 text-xs font-semibold text-muted hover:border-brand hover:text-brand">Request Revision</button>
            <button onClick={() => showPrototypeNotice("Verify")} className="inline-flex items-center gap-1.5 rounded-[10px] bg-brand px-3 py-2 text-xs font-semibold text-white hover:opacity-90"><Check size={14} /> Verify</button>
          </div>
        </div>
        {notice && <p className="mt-4 rounded-lg bg-info-soft px-3 py-2 text-xs text-info">{notice}</p>}
      </div>
    </div>
  );
}

export default function CoordinatorRequirementsPage() {
  const rows = useMemo(requirementRows, []);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<(typeof STATUS_OPTIONS)[number]>("Pending");
  const [academicYear, setAcademicYear] = useState<(typeof YEAR_OPTIONS)[number]>(YEAR_OPTIONS[0]);
  const [selectedRow, setSelectedRow] = useState<RequirementRow | null>(null);

  const filteredRows = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return rows.filter((row) => {
      const matchesQuery = normalizedQuery.length === 0 || [
        row.student.name,
        row.student.studentNumber,
        row.requirement,
      ].some((value) => value.toLowerCase().includes(normalizedQuery));
      const matchesStatus = status === STATUS_OPTIONS[0] || row.status === status;
      const matchesYear = academicYear === YEAR_OPTIONS[0] || row.student.academicYear === academicYear;
      return matchesQuery && matchesStatus && matchesYear;
    });
  }, [academicYear, query, rows, status]);

  const pendingCount = rows.filter((row) => row.status === "Pending").length;
  const verifiedCount = rows.filter((row) => row.status === "Verified").length;
  const queueTitle = status === "Verified" ? "Verified requirements" : "Needs coordinator action";
  const queueDescription = status === "Verified"
    ? "Previously verified records available for reference."
    : "Requirements currently waiting for coordinator verification.";

  return (
    <AppShell
      items={NAV}
      roleTag="Coordinator Portal"
      title="Requirements"
      name={COORDINATOR.name}
      sub={COORDINATOR.sub}
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5">
        <SummaryCard
          label="Pending Review"
          value={String(pendingCount)}
          hint="Awaiting coordinator verification"
          active={status === "Pending"}
          onClick={() => setStatus("Pending")}
        />
        <SummaryCard
          label="Verified"
          value={String(verifiedCount)}
          hint="Successfully verified"
          active={status === "Verified"}
          onClick={() => setStatus("Verified")}
        />
      </div>

      <Card>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_180px_180px]">
          <label className="relative block">
            <span className="sr-only">Search requirements</span>
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-light" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search student, student number, or requirement..."
              className="h-11 w-full rounded-[10px] border border-border bg-white pl-9 pr-3 text-sm text-ink outline-none focus:border-brand"
            />
          </label>
          <label>
            <span className="sr-only">Status filter</span>
            <select value={status} onChange={(event) => setStatus(event.target.value as (typeof STATUS_OPTIONS)[number])} className="h-11 w-full rounded-[10px] border border-border bg-white px-3 text-sm text-ink outline-none focus:border-brand">
              {STATUS_OPTIONS.map((option) => <option key={option}>{option}</option>)}
            </select>
          </label>
          <label>
            <span className="sr-only">Academic Year filter</span>
            <select value={academicYear} onChange={(event) => setAcademicYear(event.target.value as (typeof YEAR_OPTIONS)[number])} className="h-11 w-full rounded-[10px] border border-border bg-white px-3 text-sm text-ink outline-none focus:border-brand">
              {YEAR_OPTIONS.map((option) => <option key={option}>{option}</option>)}
            </select>
          </label>
        </div>
      </Card>

      <Card
        title={queueTitle}
        action={<span className="text-xs text-muted-light">{filteredRows.length} records</span>}
      >
        <p className="mb-4 text-xs text-muted">{queueDescription}</p>
        {filteredRows.length > 0 ? (
          <div className="space-y-3">
            {filteredRows.map((row) => (
              <div key={row.id} className={`flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${row.status === "Pending" ? "border-warn/20 bg-warn-soft" : "border-border bg-white"}`}>
                <div>
                  <p className="text-sm font-semibold text-ink">{row.student.name}</p>
                  <p className="mt-1 text-xs text-muted">{row.requirement} · {row.submitted} · {statusLabel(row.status)}</p>
                </div>
                <button onClick={() => setSelectedRow(row)} className="inline-flex items-center justify-center gap-1.5 rounded-[10px] border border-border bg-white px-3 py-2 text-xs font-semibold text-muted hover:border-brand hover:text-brand">
                  <Eye size={14} /> {row.status === "Pending" ? "Review requirement" : "View requirement"}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border px-3 py-12 text-center">
            <p className="text-sm font-medium text-ink">No requirements in this view</p>
            <p className="mt-1 text-xs text-muted">Try adjusting the search or filters.</p>
          </div>
        )}
      </Card>

      {selectedRow && <RequirementReview row={selectedRow} onClose={() => setSelectedRow(null)} />}
    </AppShell>
  );
}
