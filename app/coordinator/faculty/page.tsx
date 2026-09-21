"use client";

import { useMemo, useState } from "react";
import {
  Bell,
  Check,
  ClipboardCheck,
  LayoutDashboard,
  MapPin,
  Search,
  ShieldCheck,
  UserCog,
  Users,
} from "lucide-react";
import { AppShell, type NavItem } from "@/components/layout/AppShell";
import { Card } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { COORDINATOR, COMPANIES } from "@/lib/data";
import { STUDENT_RECORDS } from "@/app/coordinator/students/student-data";

const MAX_STUDENTS = 5;

const NAV: NavItem[] = [
  { label: "Dashboard", href: "/coordinator", icon: LayoutDashboard, mobile: true },
  { label: "Students", href: "/coordinator/students", icon: Users, mobile: true },
  { label: "Requirements", href: "/coordinator/requirements", icon: ClipboardCheck },
  { label: "Faculty Assignment", href: "/coordinator/faculty", icon: UserCog, mobile: true },
  { label: "Notifications", href: "/coordinator/notifications", icon: Bell },
  { label: "Export Eligibility", href: "/coordinator/export", icon: ShieldCheck, mobile: true },
];

function adviserSurname(name: string) {
  return name.split(" ").at(-1) ?? name;
}

function companyFor(name: string) {
  return COMPANIES.find((company) => company.name === name);
}

export default function CoordinatorFacultyAssignmentPage() {
  const [assignments, setAssignments] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      STUDENT_RECORDS.map((student) => [student.id, student.adviser]),
    ),
  );
  const [selectedStudentId, setSelectedStudentId] = useState(STUDENT_RECORDS[0]?.id ?? "");
  const [selectedAdviser, setSelectedAdviser] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("Needs assignment");
  const [notice, setNotice] = useState("");

  const selectedStudent = STUDENT_RECORDS.find((student) => student.id === selectedStudentId);
  const selectedCompany = selectedStudent ? companyFor(selectedStudent.company) : undefined;
  const assignedStudentIds = Object.entries(assignments)
    .filter(([, adviser]) => adviser.length > 0)
    .map(([studentId]) => studentId);
  const unassignedStudents = STUDENT_RECORDS.filter((student) => !assignments[student.id]);

  const filteredStudents = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const students = statusFilter === "Assigned" ? STUDENT_RECORDS.filter((student) => assignments[student.id]) : unassignedStudents;

    return students.filter((student) => [
      student.name,
      student.studentNumber,
      student.company,
    ].some((value) => value.toLowerCase().includes(normalizedQuery)));
  }, [assignments, query, statusFilter, unassignedStudents]);

  const adviserLoads = COORDINATOR.faculty.map((adviser) => {
    const surname = adviserSurname(adviser.name);
    const load = Object.values(assignments).filter((assignedAdviser) => assignedAdviser.includes(surname)).length;
    return { ...adviser, load };
  });

  function selectStudent(studentId: string) {
    setSelectedStudentId(studentId);
    setSelectedAdviser(assignments[studentId] ?? "");
    setNotice("");
  }

  function assignStudent() {
    if (!selectedStudent || !selectedAdviser) return;

    const adviser = adviserLoads.find((item) => item.name === selectedAdviser);
    if (!adviser) return;

    const currentAdviser = assignments[selectedStudent.id];
    const isChangingAdviser = currentAdviser !== selectedAdviser;
    const nextLoad = adviser.load + (isChangingAdviser ? 1 : 0);

    if (nextLoad > MAX_STUDENTS) {
      setNotice(`${adviser.name} is already at the maximum capacity of ${MAX_STUDENTS} students.`);
      return;
    }

    setAssignments((current) => ({ ...current, [selectedStudent.id]: selectedAdviser }));
    setNotice("Assignment updated in this prototype view only. No database record was changed.");
  }

  return (
    <AppShell
      items={NAV}
      roleTag="Coordinator Portal"
      title="Faculty Assignment"
      name={COORDINATOR.name}
      sub={COORDINATOR.sub}
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-5">
        <SummaryCard label="Students needing assignment" value={String(unassignedStudents.length)} hint="Awaiting an adviser" />
        <SummaryCard label="Assigned students" value={String(assignedStudentIds.length)} hint="Current local assignments" />
        <SummaryCard label="Faculty Advisers" value={String(adviserLoads.length)} hint="Available in this program" />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-5">
        <Card title="Students requiring assignment" className="xl:col-span-3" action={<Pill tone={unassignedStudents.length ? "amber" : "green"}>{unassignedStudents.length} awaiting</Pill>}>
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_180px]">
            <label className="relative block">
              <span className="sr-only">Search student</span>
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-light" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search student, student number, or company..." className="h-10 w-full rounded-[10px] border border-border pl-9 pr-3 text-sm outline-none focus:border-brand" />
            </label>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="h-10 rounded-[10px] border border-border bg-white px-3 text-sm text-ink outline-none focus:border-brand">
              <option>Needs assignment</option>
              <option>Assigned</option>
            </select>
          </div>
          {filteredStudents.length > 0 ? (
            <div className="space-y-3">
              {filteredStudents.map((student) => (
                <button key={student.id} type="button" onClick={() => selectStudent(student.id)} className={`w-full rounded-xl border p-4 text-left transition-colors ${selectedStudentId === student.id ? "border-brand bg-brand-soft" : "border-border bg-white hover:border-brand/40"}`}>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm font-semibold text-ink">{student.name}</p>
                      <p className="mt-1 text-xs text-muted">{student.studentNumber} · {student.program} · {student.section}</p>
                      <p className="mt-3 text-xs font-medium text-ink">{student.company}</p>
                      <p className="mt-1 flex items-center gap-1 text-xs text-muted-light"><MapPin size={12} /> {student.location}</p>
                    </div>
                    <Pill tone={assignments[student.id] ? "green" : "amber"}>{assignments[student.id] ? "Assigned" : "Select"}</Pill>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-border px-4 py-10 text-center">
              <p className="text-sm font-medium text-ink">No students currently need assignment</p>
              <p className="mt-1 text-xs text-muted">Existing adviser assignments can be selected below for reassignment.</p>
            </div>
          )}
        </Card>

        <Card title="Company location" className="xl:col-span-2" action={<span className="flex items-center gap-1 text-xs text-muted"><MapPin size={13} /> Placement context</span>}>
          <div className="relative h-48 overflow-hidden rounded-xl bg-[#EEF1F5]">
            {COMPANIES.map((company) => {
              const isSelected = selectedCompany?.name === company.name;
              return (
                <div key={company.name} style={{ left: `${company.pos[0]}%`, top: `${company.pos[1]}%` }} className="absolute -translate-x-1/2 -translate-y-1/2">
                  <div className={`flex items-center justify-center rounded-full border-2 ${isSelected ? "h-10 w-10 border-brand bg-brand text-white" : "h-7 w-7 border-brand/40 bg-white text-brand"}`}>
                    <MapPin size={isSelected ? 18 : 14} fill={isSelected ? "currentColor" : "none"} />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-4 rounded-xl border border-border p-3">
            <p className="text-xs text-muted-light">Selected student placement</p>
            <p className="mt-1 text-sm font-semibold text-ink">{selectedStudent?.company ?? "Select a student"}</p>
            <p className="mt-1 text-xs text-muted">{selectedStudent?.location ?? "A company location will appear here."}</p>
          </div>
          <div className="mt-4 space-y-2">
            {COMPANIES.map((company) => <div key={company.name} className={`flex items-start gap-2 text-xs ${selectedCompany?.name === company.name ? "font-semibold text-ink" : "text-muted"}`}><MapPin size={13} className="mt-0.5 shrink-0 text-brand" /><span>{company.name} <span className="font-normal text-muted-light">· {company.addr}</span></span></div>)}
          </div>
        </Card>
      </div>

      {selectedStudent && (
        <Card title="Faculty Adviser assignment" action={<Pill tone={assignments[selectedStudent.id] ? "green" : "amber"}>{assignments[selectedStudent.id] ? "Reassignment available" : "Needs adviser"}</Pill>}>
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
            <div className="xl:col-span-2">
              <p className="text-sm font-semibold text-ink">{selectedStudent.name}</p>
              <p className="mt-1 text-xs text-muted">{selectedStudent.studentNumber} · {selectedStudent.program} · {selectedStudent.section}</p>
              <div className="mt-4 rounded-xl bg-surface p-4">
                <p className="text-xs text-muted-light">Host Training Establishment</p>
                <p className="mt-1 text-sm font-medium text-ink">{selectedStudent.company}</p>
                <p className="mt-1 flex items-center gap-1 text-xs text-muted"><MapPin size={12} /> {selectedStudent.location}</p>
                <p className="mt-4 text-xs text-muted-light">Current assignment</p>
                <p className="mt-1 text-sm font-medium text-ink">{assignments[selectedStudent.id] || "No adviser assigned"}</p>
              </div>
            </div>
            <div className="xl:col-span-3">
              <p className="mb-3 text-xs font-semibold text-ink">Select an available Faculty Adviser</p>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {adviserLoads.map((adviser) => {
                  const isCurrent = assignments[selectedStudent.id] === adviser.name;
                  const isFull = adviser.load >= MAX_STUDENTS && !isCurrent;
                  return (
                    <button key={adviser.name} type="button" disabled={isFull} onClick={() => { setSelectedAdviser(adviser.name); setNotice(""); }} className={`rounded-xl border p-3 text-left transition-colors ${selectedAdviser === adviser.name ? "border-brand bg-brand-soft" : "border-border bg-white"} ${isFull ? "cursor-not-allowed opacity-55" : "hover:border-brand/50"}`}>
                      <div className="flex items-start justify-between gap-2"><p className="text-xs font-semibold text-ink">{adviser.name}</p>{selectedAdviser === adviser.name && <Check size={15} className="shrink-0 text-brand" />}</div>
                      <p className="mt-3 text-xs text-muted">{adviser.load} / {MAX_STUDENTS} students</p>
                      <p className={`mt-1 text-[11px] font-medium ${isFull ? "text-warn" : "text-success"}`}>{isFull ? "Full" : isCurrent ? "Current adviser" : "Available"}</p>
                    </button>
                  );
                })}
              </div>
              <div className="mt-5 flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
                <div><p className="text-xs text-muted-light">Assignment confirmation</p><p className="mt-1 text-sm font-semibold text-ink">{selectedAdviser || "Select an adviser to continue"}</p></div>
                <button type="button" disabled={!selectedAdviser || selectedAdviser === assignments[selectedStudent.id]} onClick={assignStudent} className="inline-flex items-center justify-center gap-2 rounded-[10px] bg-brand px-3 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"><UserCog size={14} /> Assign Faculty Adviser</button>
              </div>
              {notice && <p className="mt-3 rounded-lg bg-info-soft px-3 py-2 text-xs text-info">{notice}</p>}
            </div>
          </div>
        </Card>
      )}

      <Card title="Current assignments" action={<span className="text-xs text-muted-light">{assignedStudentIds.length} assigned</span>}>
        <div className="space-y-2">
          {STUDENT_RECORDS.filter((student) => assignments[student.id]).map((student) => (
            <div key={student.id} className="flex flex-col gap-3 rounded-xl border border-border p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-3 sm:gap-6">
                <span className="text-xs font-semibold text-ink">{student.name}</span>
                <span className="text-xs text-muted">{assignments[student.id]}</span>
                <span className="text-xs text-muted">{student.company}</span>
              </div>
              <button type="button" onClick={() => selectStudent(student.id)} className="self-start rounded-lg px-2.5 py-2 text-xs font-semibold text-brand hover:bg-brand-soft sm:self-auto">Reassign</button>
            </div>
          ))}
        </div>
      </Card>
    </AppShell>
  );
}

function SummaryCard({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-2xl border border-border bg-white p-4 sm:p-5">
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className="mb-1 mt-2 text-xl font-semibold text-ink sm:text-2xl">{value}</p>
      <p className="text-xs text-muted-light">{hint}</p>
    </div>
  );
}
