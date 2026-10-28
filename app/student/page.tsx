import Link from "next/link";
import { Card, StatCard } from "@/components/ui/Card";
import { Empty, Flash } from "@/components/ui/Form";
import { Notifications } from "@/components/practicum/Notifications";
import { Announcements } from "@/components/practicum/Announcements";
import { HoursProgress, PlacementFacts, StatusPill, StepTracker } from "@/components/practicum/Tracker";
import { getStudentBundle } from "@/lib/student";
import { getLatestAssessment } from "@/lib/recommend";
import type { PageProps } from "@/lib/flash";

export const dynamic = "force-dynamic";

export default async function StudentDashboard({ searchParams }: PageProps) {
  const { me, bundle } = await getStudentBundle();
  const assessment = await getLatestAssessment(me.student_id);

  if (!bundle) {
    return <Empty>No practicum term is open yet. Your coordinator will set one up.</Empty>;
  }

  const approved = bundle.requirements.filter((r) => r.latest?.status === "approved").length;
  const returned = bundle.requirements.filter((r) => r.latest?.status === "rejected");
  const stepsDone = bundle.steps.filter((s) => s.done).length;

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
        <StatCard label="Hours rendered" value={bundle.hours.toFixed(1)} hint={bundle.placement.required_hours ? `of ${bundle.placement.required_hours} required` : "Required hours not set"} />
        <StatCard
          label="Skill assessment"
          value={assessment.state === "ok" ? "Taken" : assessment.state === "tampered" ? "Check failed" : "Not taken"}
          hint={assessment.state === "none" ? "Take it to get recommendations" : undefined}
        />
      </div>

      <Announcements recipient={me.id} />

      <Card title="My practicum progress">
        <StepTracker steps={bundle.steps} />
      </Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <Card title="Placement" className="lg:col-span-3">
          <PlacementFacts b={bundle} />
          <div className="mt-5">
            <HoursProgress hours={bundle.hours} required={bundle.placement.required_hours} verified={bundle.verifiedHours} />
          </div>
          {bundle.placement.final_grade && (
            <p className="mt-4 rounded-lg bg-success-soft px-3 py-2 text-sm text-success">Final grade: {bundle.placement.final_grade}</p>
          )}
        </Card>
        <Notifications userId={me.id} back="/student" className="lg:col-span-2" />
      </div>
    </>
  );
}
