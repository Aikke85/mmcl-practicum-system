import Link from "next/link";
import { Circle } from "lucide-react";
import { Card, StatCard } from "@/components/ui/Card";
import { Empty, Flash } from "@/components/ui/Form";
import { Pill } from "@/components/ui/Pill";
import { BUTTON, BUTTON_BASE } from "@/components/ui/button-styles";
import { db } from "@/lib/db";
import { MESSAGING_ENABLED, PHASES } from "@/lib/constants";
import { phaseLocks } from "@/lib/practicum";
import { Notifications } from "@/components/practicum/Notifications";
import { Announcements } from "@/components/practicum/Announcements";
import { HoursProgress, PlacementFacts, StatusPill, StepTracker } from "@/components/practicum/Tracker";
import { getStudentBundle } from "@/lib/student";
import { getLatestAssessment } from "@/lib/recommend";
import type { PageProps } from "@/lib/flash";

export const dynamic = "force-dynamic";

export default async function StudentDashboard(props: PageProps) {
  const searchParams = await props.searchParams;
  const { me, bundle } = await getStudentBundle();
  const assessment = await getLatestAssessment(me.student_id);

  if (!bundle) {
    return <Empty>No practicum term is open yet. Your coordinator will set one up.</Empty>;
  }

  const approved = bundle.requirements.filter((r) => r.latest?.status === "approved").length;
  const returned = bundle.requirements.filter((r) => r.latest?.status === "rejected");
  const stepsDone = bundle.steps.filter((s) => s.done).length;
  // The current phase is the first one with unfinished steps; "Next steps" lists a few of them.
  const current = PHASES.find((p) => bundle.steps.some((s) => s.phase === p && !s.done));
  const nextSteps = bundle.steps.filter((s) => s.phase === current && !s.done).slice(0, 3);
  const locks = phaseLocks(bundle.requirements, bundle.program?.phase_lock ?? false);
  const uploadsOpen = bundle.requirements.some((r) => r.latest?.status !== "approved" && r.latest?.status !== "pending" && !locks.has(r.requirement.phase));
  let unreadQuery = db()
    .from("notification")
    .select("notification_id", { count: "exact", head: true })
    .eq("user_id", me.id)
    .is("read_at", null);
  // Same rule as the bell: old message notifications don't count while Messages are off.
  if (!MESSAGING_ENABLED) unreadQuery = unreadQuery.or("link.is.null,link.not.like./messages*");
  const { count: unread } = await unreadQuery;

  return (
    <>
      <Flash searchParams={searchParams} />
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <p className="text-base font-semibold text-ink">Welcome, {me.full_name.split(" ")[0]}</p>
          <p className="mt-1 text-sm text-muted">
            {bundle.company ? `Placed at ${bundle.company.name}.` : "You are not placed with a company yet."}{" "}
            {bundle.adviser ? `Your adviser is ${bundle.adviser.full_name}.` : ""}
          </p>
        </div>
        <StatusPill status={bundle.placement.status} />
      </div>
      {bundle.placement.final_grade && (
        <p className="rounded-lg bg-success-soft px-4 py-2.5 text-sm text-success">Final grade: {bundle.placement.final_grade}</p>
      )}

      {returned.length > 0 && (
        <p className="rounded-lg border border-brand/20 bg-brand-soft px-4 py-2.5 text-sm text-brand">
          {returned.length} requirement{returned.length > 1 ? "s were" : " was"} returned for resubmission.{" "}
          <Link href="/student/requirements" className="font-semibold underline">
            Review and resubmit
          </Link>
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">
        <StatCard label="Workflow steps done" value={`${stepsDone}/${bundle.steps.length}`} />
        <StatCard label="Requirements approved" value={`${approved}/${bundle.requirements.length}`} />
        <StatCard label="Approved hours" value={bundle.hours.toFixed(1)} hint={bundle.placement.required_hours ? `of ${bundle.placement.required_hours} required` : "Required hours not set"} />
        <StatCard
          label="Skill assessment"
          value={assessment.state === "ok" ? "Taken" : assessment.state === "tampered" ? "Check failed" : "Not taken"}
          hint={assessment.state === "none" ? "Take it to get recommendations" : undefined}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <Card title="My practicum progress" className="lg:col-span-3">
          <StepTracker steps={bundle.steps} progressive />
        </Card>
        <Card title="Next steps" className="lg:col-span-2">
          {nextSteps.length === 0 ? (
            <Empty>Nothing waiting on you right now.</Empty>
          ) : (
            <ul className="space-y-2.5">
              {nextSteps.map((s) => (
                <li key={s.id} className="flex items-start gap-2">
                  <Circle size={16} className="mt-0.5 shrink-0 text-muted-light" />
                  <div className="min-w-0">
                    <p className="text-sm text-ink">{s.title}</p>
                    {s.responsible && <p className="text-[11px] text-muted-light">{s.responsible}</p>}
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {uploadsOpen && (
              <Link href="/student/requirements" className={`${BUTTON_BASE} ${BUTTON.primary}`}>
                Upload documents
              </Link>
            )}
            {assessment.state === "none" && (
              <Link href="/student/assessment" className={`${BUTTON_BASE} ${BUTTON.secondary}`}>
                Take the skill assessment
              </Link>
            )}
          </div>
        </Card>
      </div>

      <details className="group" open={(unread ?? 0) > 0}>
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-xl border border-border bg-white px-5 py-3.5 sm:px-6">
          <span className="text-sm font-medium text-ink">
            <span className="mr-2 inline-block text-brand transition-transform group-open:rotate-90">›</span>
            Placement details, announcements and notifications
          </span>
          {(unread ?? 0) > 0 && <Pill tone="red">{unread} unread</Pill>}
        </summary>
        <div className="mt-5 flex flex-col gap-5">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
            <Card title="Placement" className="lg:col-span-3">
              <PlacementFacts b={bundle} />
              <div className="mt-5">
                <HoursProgress hours={bundle.hours} required={bundle.placement.required_hours} pending={bundle.pendingHours} />
              </div>
            </Card>
            <Notifications userId={me.id} back="/student" className="lg:col-span-2" />
          </div>
          <Announcements recipient={me.id} />
        </div>
      </details>
    </>
  );
}
