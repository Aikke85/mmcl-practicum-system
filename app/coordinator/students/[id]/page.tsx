"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Bell,
  Check,
  ClipboardCheck,
  Download,
  Eye,
  FileCheck2,
  Flag,
  LayoutDashboard,
  MoreHorizontal,
  UserCog,
  Users,
} from "lucide-react";
import { AppShell, type NavItem } from "@/components/layout/AppShell";
import { Card } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { COORDINATOR } from "@/lib/data";
import { getStudentRecord, type StudentRecord, type WorkflowState } from "../student-data";

const NAV: NavItem[] = [
  { label: "Dashboard", href: "/coordinator", icon: LayoutDashboard, mobile: true },
  { label: "Students", href: "/coordinator/students", icon: Users, mobile: true },
  { label: "Requirements", href: "/coordinator/requirements", icon: ClipboardCheck },
  { label: "Faculty Assignment", href: "/coordinator/faculty", icon: UserCog, mobile: true },
  { label: "Notifications", href: "/coordinator/notifications", icon: Bell },
  { label: "Export Eligibility", href: "/coordinator/export", icon: FileCheck2, mobile: true },
];

const STATE_STYLES: Record<WorkflowState, string> = {
  completed: "bg-success text-white border-success",
  current: "bg-brand text-white border-brand",
  upcoming: "bg-white text-muted-light border-border",
};

function WorkflowIcon({ state }: { state: WorkflowState }) {
  if (state === "completed") return <Check size={14} />;
  if (state === "current") return <span className="h-2 w-2 rounded-full bg-white" />;
  return <span className="h-2 w-2 rounded-full bg-border" />;
}

function DetailLabel({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-light">{label}</p>
      <p className="mt-1 text-sm font-medium text-ink">{value}</p>
    </div>
  );
}

function StudentNotFound() {
  return (
    <AppShell items={NAV} roleTag="Coordinator Portal" title="Student record" name={COORDINATOR.name} sub={COORDINATOR.sub}>
      <Card>
        <p className="text-sm font-medium text-ink">Student record not found</p>
        <Link href="/coordinator/students" className="mt-3 inline-flex text-sm font-semibold text-brand">Back to Students</Link>
      </Card>
    </AppShell>
  );
}

function StudentOverview({ student }: { student: StudentRecord }) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <Card title="Student information">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <DetailLabel label="Student Number" value={student.studentNumber} />
          <DetailLabel label="Program" value={student.program} />
          <DetailLabel label="Section" value={student.section} />
          <DetailLabel label="Email" value={student.email} />
          <DetailLabel label="Phone" value={student.phone} />
        </div>
      </Card>
      <Card title="Practicum placement">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <DetailLabel label="Host Training Establishment" value={student.company} />
          <DetailLabel label="Location" value={student.location} />
          <DetailLabel label="Faculty Adviser" value={student.adviser} />
          <DetailLabel label="Current placement/deployment status" value={student.status} />
        </div>
      </Card>
    </div>
  );
}

function ApplicationAndRequirements({ student }: { student: StudentRecord }) {
  const pendingCount = student.requirements.filter((item) => item.status === "Pending").length;

  return (
    <Card title="Application & requirements">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="space-y-5 lg:col-span-2">
          <DetailLabel label="Application status" value={student.application.status} />
          <DetailLabel label="Submission information" value={student.application.submitted} />
          <DetailLabel label="Practicum period" value={student.application.period} />
          <button className="flex items-center gap-2 rounded-[10px] border border-border px-3 py-2 text-xs font-semibold text-muted hover:border-brand hover:text-brand">
            <Eye size={14} /> View application record
          </button>
        </div>

        <div className="lg:col-span-3">
          {pendingCount > 0 && (
            <div className="mb-4 flex flex-col gap-3 rounded-xl border border-warn/20 bg-warn-soft p-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold text-ink">Action required</p>
                <p className="mt-1 text-[11px] text-muted">{pendingCount} requirement{pendingCount === 1 ? "" : "s"} need verification.</p>
              </div>
              <button className="inline-flex items-center justify-center gap-2 rounded-[10px] bg-brand px-3 py-2 text-xs font-semibold text-white"><ClipboardCheck size={14} /> Review</button>
            </div>
          )}
          <div className="overflow-x-auto">
            <div className="min-w-[500px]">
              <div className="grid grid-cols-12 border-b border-border px-3 pb-3 text-xs font-medium text-muted-light">
                <span className="col-span-6">Requirement</span>
                <span className="col-span-3">Status</span>
                <span className="col-span-3 text-right">Action</span>
              </div>
              {student.requirements.map((requirement) => {
                const verified = requirement.status === "Verified";
                const pending = requirement.status === "Pending";
                return (
                  <div key={requirement.name} className="grid grid-cols-12 items-center border-b border-border px-3 py-4 text-sm last:border-b-0">
                    <span className="col-span-6 font-medium text-ink">{requirement.name}</span>
                    <span className="col-span-3"><Pill tone={verified ? "green" : pending ? "amber" : "neutral"}>{requirement.status}</Pill></span>
                    <span className="col-span-3 flex justify-end">
                      <button className={`flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold ${pending ? "text-brand" : "text-muted"}`}>
                        {pending ? <ClipboardCheck size={14} /> : <Eye size={14} />} {pending ? "Review" : "View"}
                      </button>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}

function DeploymentAndMonitoring({ student }: { student: StudentRecord }) {
  return (
    <Card title="Practicum monitoring" action={<Pill tone={student.currentStep >= 5 ? "green" : "neutral"}>{student.monitoring.status}</Pill>}>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3 lg:col-span-1 lg:block lg:space-y-5">
          <DetailLabel label="Latest monitoring date" value={student.monitoring.date} />
          <DetailLabel label="Performance/status" value={student.monitoring.performance} />
          <DetailLabel label="Monitoring stage" value={student.currentStep >= 5 ? "Active" : "Awaiting deployment"} />
        </div>
        <div className="lg:col-span-2">
          <div className="rounded-xl bg-surface p-4">
            <p className="text-xs font-semibold text-ink">Latest observation</p>
            <p className="mt-2 text-sm leading-6 text-muted">{student.monitoring.observation}</p>
            <p className="mt-4 flex items-center gap-2 text-xs font-semibold text-ink"><Flag size={14} className="text-muted" /> Concerns</p>
            <p className="mt-2 text-xs text-muted">{student.monitoring.concern}</p>
          </div>
          <button className="mt-4 flex items-center gap-2 rounded-[10px] border border-border px-3 py-2 text-xs font-semibold text-muted hover:border-brand hover:text-brand"><Eye size={14} /> View monitoring records</button>
        </div>
      </div>
    </Card>
  );
}

function EvaluationAndCompletion({ student }: { student: StudentRecord }) {
  const completed = student.evaluation.status === "Completed";
  return (
    <Card title="Evaluation & completion" action={<Pill tone={completed ? "green" : "neutral"}>{student.evaluation.status}</Pill>}>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <DetailLabel label="Evaluation status" value={student.evaluation.status} />
        <DetailLabel label="Evaluator / Faculty Adviser" value={student.adviser} />
        <DetailLabel label="Completion status" value={completed ? "Completed" : "Not completed"} />
      </div>
      <div className="mt-6 grid grid-cols-1 gap-5 border-t border-border pt-5 md:grid-cols-2">
        <div>
          <p className="text-xs text-muted-light">Final evaluation result</p>
          <p className="mt-2 text-sm font-semibold text-ink">{student.evaluation.result}</p>
        </div>
        <div>
          <p className="text-xs text-muted-light">Completion record</p>
          <p className="mt-2 text-sm leading-6 text-muted">{student.evaluation.detail}</p>
          {completed && <button className="mt-4 flex items-center gap-2 rounded-[10px] border border-border px-3 py-2 text-xs font-semibold text-muted hover:border-brand hover:text-brand"><FileCheck2 size={14} /> View completion record</button>}
        </div>
      </div>
    </Card>
  );
}

export default function CoordinatorStudentDetailPage({ params }: { params: { id: string } }) {
  const student = getStudentRecord(params.id);

  if (!student) return <StudentNotFound />;

  return (
    <AppShell items={NAV} roleTag="Coordinator Portal" title="Student record" name={COORDINATOR.name} sub={COORDINATOR.sub}>
      <div className="flex items-center justify-between gap-4">
        <Link href="/coordinator/students" className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-brand"><ArrowLeft size={16} /> Students</Link>
        <details className="relative">
          <summary className="flex cursor-pointer list-none items-center gap-2 rounded-[10px] border border-border px-3 py-2 text-xs font-semibold text-muted"><MoreHorizontal size={16} /> Actions</summary>
          <div className="absolute right-0 z-10 mt-2 w-56 rounded-2xl border border-border bg-white p-2 shadow-sm">
            <button className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-muted hover:bg-surface"><Eye size={14} /> View submitted requirements</button>
            <button className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-muted hover:bg-surface"><UserCog size={14} /> Assign Faculty Adviser</button>
            <button className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-muted hover:bg-surface"><Download size={14} /> Export student record</button>
          </div>
        </details>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-brand">Student practicum record</p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-ink">{student.name}</h2>
          <p className="mt-1 text-sm text-muted">{student.studentNumber} · {student.program}</p>
        </div>
        <Pill tone={student.statusTone}>{student.status}</Pill>
      </div>

      <Card title="Practicum progress">
        <div className="overflow-x-auto pb-1">
          <div className="flex min-w-[720px] items-start">
            {student.workflow.map((step, index) => (
              <div key={step.label} className="flex flex-1 items-start">
                <div className="flex min-w-0 flex-1 flex-col items-center text-center">
                  <div className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs ${STATE_STYLES[step.state]}`}><WorkflowIcon state={step.state} /></div>
                  <p className={`mt-2 text-[11px] font-semibold ${step.state === "upcoming" ? "text-muted-light" : "text-ink"}`}>{step.label}</p>
                  <p className="mt-1 text-[10px] text-muted-light">{step.state === "completed" ? "Completed" : step.state === "current" ? "Current" : "Not reached"}</p>
                </div>
                {index < student.workflow.length - 1 && <div className={`mt-4 h-0.5 w-full ${step.state === "completed" ? "bg-success" : "bg-border"}`} />}
              </div>
            ))}
          </div>
        </div>
      </Card>

      <StudentOverview student={student} />
      <ApplicationAndRequirements student={student} />
      <DeploymentAndMonitoring student={student} />
      <EvaluationAndCompletion student={student} />
    </AppShell>
  );
}
