"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Bell,
  ClipboardCheck,
  Eye,
  LayoutDashboard,
  Search,
  ShieldCheck,
  UserCog,
  Users,
} from "lucide-react";
import { AppShell, type NavItem } from "@/components/layout/AppShell";
import { Card } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { COORDINATOR } from "@/lib/data";
import { STUDENT_RECORDS } from "./student-data";

const NAV: NavItem[] = [
  { label: "Dashboard", href: "/coordinator", icon: LayoutDashboard, mobile: true },
  { label: "Students", href: "/coordinator/students", icon: Users, mobile: true },
  { label: "Requirements", href: "/coordinator/requirements", icon: ClipboardCheck },
  { label: "Faculty Assignment", href: "/coordinator/faculty", icon: UserCog, mobile: true },
  { label: "Notifications", href: "/coordinator/notifications", icon: Bell },
  { label: "Export Eligibility", href: "/coordinator/export", icon: ShieldCheck, mobile: true },
];

const STATUS_OPTIONS = ["All statuses", "Deployed", "Endorsed", "Under Review"];
const YEAR_OPTIONS = ["All academic years", "AY 2026-2027"];

export default function CoordinatorStudentsPage() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState(STATUS_OPTIONS[0]);
  const [academicYear, setAcademicYear] = useState(YEAR_OPTIONS[0]);

  const filteredStudents = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return STUDENT_RECORDS.filter((student) => {
      const matchesQuery = normalizedQuery.length === 0 || [
        student.name,
        student.studentNumber,
        student.company,
        student.adviser,
      ].some((value) => value.toLowerCase().includes(normalizedQuery));
      const matchesStatus = status === STATUS_OPTIONS[0] || student.status === status;
      const matchesYear = academicYear === YEAR_OPTIONS[0] || student.academicYear === academicYear;

      return matchesQuery && matchesStatus && matchesYear;
    });
  }, [academicYear, query, status]);

  return (
    <AppShell
      items={NAV}
      roleTag="Coordinator Portal"
      title="Students"
      name={COORDINATOR.name}
      sub={COORDINATOR.sub}
    >
      <Card>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_180px_180px]">
          <label className="relative block">
            <span className="sr-only">Search student</span>
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-light" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search student, number, company, or adviser"
              className="h-11 w-full rounded-[10px] border border-border bg-white pl-9 pr-3 text-sm text-ink outline-none transition focus:border-brand"
            />
          </label>
          <label>
            <span className="sr-only">Status filter</span>
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="h-11 w-full rounded-[10px] border border-border bg-white px-3 text-sm text-ink outline-none focus:border-brand"
            >
              {STATUS_OPTIONS.map((option) => <option key={option}>{option}</option>)}
            </select>
          </label>
          <label>
            <span className="sr-only">Academic Year filter</span>
            <select
              value={academicYear}
              onChange={(event) => setAcademicYear(event.target.value)}
              className="h-11 w-full rounded-[10px] border border-border bg-white px-3 text-sm text-ink outline-none focus:border-brand"
            >
              {YEAR_OPTIONS.map((option) => <option key={option}>{option}</option>)}
            </select>
          </label>
        </div>
      </Card>

      <Card
        title="Student records"
        action={<span className="text-xs text-muted-light">{filteredStudents.length} of {STUDENT_RECORDS.length} records</span>}
      >
        <div className="overflow-x-auto">
          <div className="min-w-[860px]">
            <div className="grid grid-cols-12 border-b border-border px-3 pb-3 text-xs font-medium text-muted-light">
              <span className="col-span-2">Student</span>
              <span className="col-span-2">Student Number</span>
              <span className="col-span-2">Status</span>
              <span className="col-span-3">Host Training Establishment</span>
              <span className="col-span-2">Faculty Adviser</span>
              <span className="col-span-1 text-right">Action</span>
            </div>
            {filteredStudents.length > 0 ? filteredStudents.map((student) => (
              <div key={student.id} className="grid grid-cols-12 items-center border-b border-border px-3 py-4 text-sm last:border-b-0">
                <div className="col-span-2 pr-3">
                  <p className="font-medium text-ink">{student.name}</p>
                  <p className="mt-1 text-xs text-muted-light">{student.section}</p>
                </div>
                <span className="col-span-2 text-xs text-muted">{student.studentNumber}</span>
                <span className="col-span-2"><Pill tone={student.statusTone}>{student.status}</Pill></span>
                <div className="col-span-3 pr-3">
                  <p className="text-xs font-medium text-ink">{student.company}</p>
                  <p className="mt-1 text-xs text-muted-light">{student.location}</p>
                </div>
                <span className="col-span-2 text-xs text-muted">{student.adviser}</span>
                <span className="col-span-1 flex justify-end">
                  <Link
                    href={`/coordinator/students/${student.id}`}
                    title={`Open ${student.name}`}
                    aria-label={`Open ${student.name}`}
                    className="rounded-lg p-2 text-muted-light hover:bg-surface hover:text-brand"
                  >
                    <Eye size={16} />
                  </Link>
                </span>
              </div>
            )) : (
              <div className="px-3 py-12 text-center">
                <p className="text-sm font-medium text-ink">No student records found</p>
                <p className="mt-1 text-xs text-muted">Try adjusting the search or filters.</p>
              </div>
            )}
          </div>
        </div>
      </Card>
    </AppShell>
  );
}
