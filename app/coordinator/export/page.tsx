"use client";

import { useMemo, useState } from "react";
import {
  Bell,
  Check,
  ClipboardCheck,
  Download,
  LayoutDashboard,
  ShieldCheck,
  UserCog,
  Users,
} from "lucide-react";
import { AppShell, type NavItem } from "@/components/layout/AppShell";
import { Card } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { COORDINATOR } from "@/lib/data";
import { STUDENT_RECORDS, type StudentRecord } from "@/app/coordinator/students/student-data";

const NAV: NavItem[] = [
  { label: "Dashboard", href: "/coordinator", icon: LayoutDashboard, mobile: true },
  { label: "Students", href: "/coordinator/students", icon: Users, mobile: true },
  { label: "Requirements", href: "/coordinator/requirements", icon: ClipboardCheck },
  { label: "Faculty Assignment", href: "/coordinator/faculty", icon: UserCog, mobile: true },
  { label: "Notifications", href: "/coordinator/notifications", icon: Bell },
  { label: "Export Eligibility", href: "/coordinator/export", icon: ShieldCheck, mobile: true },
];

function isReady(student: StudentRecord) {
  return student.requirements.length > 0 && student.requirements.every((requirement) => requirement.status === "Verified");
}

function ineligibilityReason(student: StudentRecord) {
  const incomplete = student.requirements
    .filter((requirement) => requirement.status !== "Verified")
    .map((requirement) => `${requirement.name} (${requirement.status})`);

  return incomplete.length > 0
    ? `Incomplete or unverified: ${incomplete.join(", ")}.`
    : "No supported requirements are recorded for this student.";
}

function csvValue(value: string) {
  return `"${value.replaceAll('"', '""')}"`;
}

function downloadCsv(students: StudentRecord[]) {
  const header = ["Student name", "Student number", "Program", "Company", "Faculty adviser", "Eligibility status"];
  const rows = students.map((student) => [student.name, student.studentNumber, student.program, student.company, student.adviser, "Ready for Export"]);
  const csv = [header, ...rows].map((row) => row.map(csvValue).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "practicum-export-eligibility.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export default function CoordinatorExportEligibilityPage() {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const readyStudents = useMemo(() => STUDENT_RECORDS.filter(isReady), []);
  const notReadyStudents = useMemo(() => STUDENT_RECORDS.filter((student) => !isReady(student)), []);
  const selectedReadyStudents = readyStudents.filter((student) => selectedIds.includes(student.id));

  function toggleStudent(studentId: string) {
    setSelectedIds((current) => current.includes(studentId)
      ? current.filter((id) => id !== studentId)
      : [...current, studentId]);
    setNotice("");
  }

  function exportSelected() {
    if (selectedReadyStudents.length === 0) {
      setNotice("Select at least one eligible student to export.");
      return;
    }

    downloadCsv(selectedReadyStudents);
    setNotice(`${selectedReadyStudents.length} eligible student record${selectedReadyStudents.length === 1 ? "" : "s"} exported as CSV.`);
  }

  return (
    <AppShell items={NAV} roleTag="Coordinator Portal" title="Export Eligibility" name={COORDINATOR.name} sub={COORDINATOR.sub}>
      <Card title="Ready for Export" action={<button type="button" onClick={exportSelected} className="inline-flex items-center gap-1.5 rounded-[10px] bg-brand px-3 py-2 text-xs font-semibold text-white hover:opacity-90"><Download size={14} /> Export selected</button>}>
        <p className="mb-5 text-sm text-muted">Students with every currently supported requirement marked Verified.</p>
        {notice && <p role="status" className="mb-4 rounded-lg bg-info-soft px-3 py-2 text-xs text-info">{notice}</p>}
        {readyStudents.length > 0 ? <div className="overflow-x-auto"><div className="min-w-[760px]"><div className="grid grid-cols-12 border-b border-border px-3 pb-3 text-xs font-medium text-muted-light"><span className="col-span-1">Select</span><span className="col-span-2">Student</span><span className="col-span-2">Student number</span><span className="col-span-2">Program</span><span className="col-span-2">Company / placement</span><span className="col-span-2">Faculty adviser</span><span className="col-span-1">Status</span></div>{readyStudents.map((student) => <div key={student.id} className="grid grid-cols-12 items-center border-b border-border px-3 py-4 text-sm last:border-b-0"><span className="col-span-1"><input type="checkbox" checked={selectedIds.includes(student.id)} onChange={() => toggleStudent(student.id)} aria-label={`Select ${student.name}`} className="h-4 w-4 accent-brand" /></span><span className="col-span-2 pr-3 font-medium text-ink">{student.name}</span><span className="col-span-2 text-xs text-muted">{student.studentNumber}</span><span className="col-span-2 pr-3 text-xs text-muted">{student.program}</span><span className="col-span-2 pr-3 text-xs text-muted">{student.company}</span><span className="col-span-2 text-xs text-muted">{student.adviser}</span><span className="col-span-1"><Pill tone="green"><Check size={12} className="mr-1 inline" />Ready</Pill></span></div>)}</div></div> : <div className="rounded-xl border border-dashed border-border px-4 py-10 text-center"><p className="text-sm font-medium text-ink">No students are ready for export</p><p className="mt-1 text-xs text-muted">All available student records need coordinator action.</p></div>}
      </Card>

      <Card title="Not Ready for Export">
        <p className="mb-5 text-sm text-muted">Students remain here until all currently supported requirements are verified.</p>
        {notReadyStudents.length > 0 ? <div className="space-y-3">{notReadyStudents.map((student) => <div key={student.id} className="rounded-xl border border-border p-4"><div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between"><div><div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-semibold text-ink">{student.name}</h3><Pill tone="amber">Not ready</Pill></div><p className="mt-1 text-xs text-muted">{student.studentNumber} · {student.program} · {student.company}</p><p className="mt-3 text-xs text-muted"><span className="font-semibold text-ink">Reason:</span> {ineligibilityReason(student)}</p></div><span className="text-xs text-muted-light">Adviser: {student.adviser}</span></div></div>)}</div> : <div className="rounded-xl border border-dashed border-border px-4 py-10 text-center"><p className="text-sm font-medium text-ink">All students are ready for export</p></div>}
      </Card>
    </AppShell>
  );
}
