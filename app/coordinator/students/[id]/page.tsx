import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { Button, Empty, Field, Flash, Input, Select, Textarea } from "@/components/ui/Form";
import { HoursProgress, StatusPill, StepTracker } from "@/components/practicum/Tracker";
import { RequirementList } from "@/components/practicum/Requirements";
import { EvaluationView, VisitList } from "@/components/practicum/Evaluations";
import { listCompanies, listCriteria, listProfiles } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { staffCovers } from "@/lib/access";
import { CLUSTER_LABEL, ENDORSEMENT_LABEL, MESSAGING_ENABLED, JOURNAL_STATUS, MOA_LABEL, STATUSES, STATUS_LABEL } from "@/lib/constants";
import { openForDisplay } from "@/lib/crypto";
import { loadPlacementBundle, missingRequirements } from "@/lib/practicum";
import { getLatestAssessment } from "@/lib/recommend";
import { formatDate, type PageProps } from "@/lib/flash";
import { encodeGrade, reviewSubmission, toggleStep, updatePlacement } from "@/app/coordinator/actions";

export const dynamic = "force-dynamic";

export default async function CoordinatorStudentPage(props: PageProps & { params: Promise<{ id: string }> }) {
  const [params, searchParams] = await Promise.all([props.params, props.searchParams]);
  const me = await requireStaff();
  const b = await loadPlacementBundle(params.id);
  if (!b || !(await staffCovers(me, b.placement.student_id))) notFound();

  const [companies, advisers, supervisors, criteria, assessment] = await Promise.all([
    listCompanies(),
    listProfiles({ role: "faculty", activeOnly: true }),
    listProfiles({ role: "hte", activeOnly: true }),
    listCriteria(),
    getLatestAssessment(b.student.student_id),
  ]);
  const p = b.placement;
  const back = `/coordinator/students/${p.id}`;
  // Owner decision C2: the grade is locked while any required document is not approved.
  const missingDocs = missingRequirements(b.requirements);
  const gradeLocked = missingDocs.length > 0;

  return (
    <>
      <Flash searchParams={searchParams} />
      <Card
        title={b.student.full_name}
        action={
          <div className="flex items-center gap-2">
            {MESSAGING_ENABLED && (
              <Link href={`/messages?with=${b.student.id}`} className="text-xs font-semibold text-brand">
                Message
              </Link>
            )}
            <StatusPill status={p.status} />
          </div>
        }
      >
        <dl className="mb-5 grid gap-3 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-[11px] text-muted-light">Student no. · Section</dt>
            <dd>
              {b.student.student_no ?? "—"} · {b.student.section ?? "—"}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-muted-light">Program</dt>
            <dd>{b.program?.code ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-[11px] text-muted-light">Email · Mobile</dt>
            <dd>
              {b.student.email} · {openForDisplay(b.student.phone_enc) || "—"}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-muted-light">Guardian</dt>
            <dd>{openForDisplay(b.student.guardian_enc) || "—"}</dd>
          </div>
        </dl>
        <HoursProgress hours={b.hours} required={p.required_hours} pending={b.pendingHours} />
      </Card>

      <Card title="Placement">
        <form action={updatePlacement} className="grid gap-3 md:grid-cols-3">
          <input type="hidden" name="placement_id" value={p.id} />
          <Field label="Status" hint="Set by hand; the official stage list is still pending.">
            <Select name="status" defaultValue={p.status}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Company (HTE)">
            <Select name="company_id" defaultValue={p.company_id ?? ""}>
              <option value="">None</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {c.moa_status !== "active" ? ` (${MOA_LABEL[c.moa_status]})` : ""}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Practicum adviser">
            <Select name="adviser_id" defaultValue={p.adviser_id ?? ""}>
              <option value="">Unassigned</option>
              {advisers
                .filter((a) => a.adviser_id && (me.role === "admin" || a.program_id === b.student.program_id))
                .map((a) => (
                  <option key={a.id} value={a.adviser_id!}>
                    {a.full_name}
                  </option>
                ))}
            </Select>
          </Field>
          <Field label="Company supervisor">
            <Select name="supervisor_id" defaultValue={p.supervisor_id ?? ""}>
              <option value="">Unassigned</option>
              {supervisors
                .filter((s) => s.rep_id && (!p.company_id || s.company_id === p.company_id))
                .map((s) => (
                  <option key={s.id} value={s.rep_id!}>
                    {s.full_name}
                  </option>
                ))}
            </Select>
          </Field>
          <Field label="Position">
            <Input name="position" defaultValue={p.position ?? ""} maxLength={150} />
          </Field>
          <Field label="Type of OJT">
            <Select name="ojt_type" defaultValue={p.ojt_type ?? ""}>
              <option value="">Not set</option>
              <option value="on-site">On-site</option>
              <option value="remote">Remote</option>
              <option value="hybrid">Hybrid</option>
            </Select>
          </Field>
          <Field label="Start date">
            <Input type="date" name="start_date" defaultValue={p.start_date ?? ""} />
          </Field>
          <Field label="End date">
            <Input type="date" name="end_date" defaultValue={p.end_date ?? ""} />
          </Field>
          <Field label="Required hours" hint={b.program?.hours_source ? `Program default source: ${b.program.hours_source}` : "No program default set."}>
            <Input type="number" name="required_hours" min={0} defaultValue={p.required_hours ?? ""} />
          </Field>
          <div className="md:col-span-3">
            <Button>Save placement</Button>
            {p.acceptance_confirmed_at && <span className="ml-3 text-xs text-success">HTE confirmed acceptance on {formatDate(p.acceptance_confirmed_at)}</span>}
          </div>
        </form>
      </Card>

      <Card title="Workflow checklist">
        <p className="mb-4 text-xs text-muted-light">Tick manual steps as they happen. Steps marked &quot;updates automatically&quot; follow the records.</p>
        <StepTracker steps={b.steps} toggleAction={toggleStep} placementId={p.id} />
      </Card>

      <Card title="Requirements">
        <RequirementList items={b.requirements} reviewAction={reviewSubmission} placementId={p.id} back={back} />
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Endorsements">
          {b.endorsements.length === 0 ? (
            <Empty>No endorsement requests.</Empty>
          ) : (
            <ul className="space-y-2 text-sm">
              {b.endorsements.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-2">
                  <span>
                    {e.company_name} <span className="text-xs text-muted-light">{e.reference_no}</span>
                  </span>
                  <Pill tone={ENDORSEMENT_LABEL[e.status][1]}>{ENDORSEMENT_LABEL[e.status][0]}</Pill>
                </li>
              ))}
            </ul>
          )}
          <Link href="/coordinator/endorsements" className="mt-3 inline-block text-xs font-semibold text-brand">
            Go to endorsement requests
          </Link>
        </Card>
        <Card title="Skill assessment">
          {assessment.state === "ok" ? (
            <ul className="space-y-1 text-xs">
              {Object.entries(assessment.result.scores).map(([k, v]) => (
                <li key={k} className="flex justify-between border-b border-border py-1">
                  <span className="text-muted">{CLUSTER_LABEL[k] ?? k}</span>
                  <span className="font-semibold">{v.toFixed(2)} / 5</span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>{assessment.state === "tampered" ? "The stored result failed its integrity check." : "Not taken yet."}</Empty>
          )}
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Time records and journals">
          <p className="mb-2 text-xs text-muted">
            {b.timeRecords.length} days logged · {b.hours.toFixed(1)} h approved by the HTE · {b.pendingHours.toFixed(1)} h waiting
          </p>
          {b.journals.length === 0 ? (
            <Empty>No journals.</Empty>
          ) : (
            <ul className="space-y-1 text-xs">
              {b.journals.map((j) => (
                <li key={j.id} className="flex justify-between border-b border-border py-1">
                  <span>Journal, week of {formatDate(j.week_date)}</span>
                  <span>
                    {JOURNAL_STATUS[j.status][0]}
                    {j.verified_by_rep ? " · Verified by HTE" : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Adviser visits">
          <VisitList visits={b.visits} />
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="HTE performance evaluation">
          <EvaluationView evaluation={b.evaluations.find((e) => e.kind === "performance")} criteria={criteria} emptyText="Not submitted yet." />
        </Card>
        <Card title="Student's host evaluation">
          <EvaluationView evaluation={b.evaluations.find((e) => e.kind === "host")} criteria={criteria} emptyText="Not submitted yet." />
        </Card>
      </div>

      <Card title="Presentation and final grade">
        <p className="mb-3 text-sm text-ink">
          Adviser evaluation:{" "}
          {p.adviser_eval ? (
            <strong>
              {p.adviser_eval}
              {p.adviser_eval_notes ? ` · ${p.adviser_eval_notes}` : ""}
            </strong>
          ) : (
            <span className="text-muted">not submitted</span>
          )}
        </p>
        <form action={encodeGrade} className="grid gap-3 md:grid-cols-3">
          <input type="hidden" name="placement_id" value={p.id} />
          <Field label="Presentation schedule">
            <Input type="datetime-local" name="presentation_at" defaultValue={p.presentation_at ? p.presentation_at.slice(0, 16) : ""} />
          </Field>
          <Field label="Presentation score (0 to 100)">
            <Input type="number" name="presentation_score" min={0} max={100} step={0.01} defaultValue={p.presentation_score ?? ""} />
          </Field>
          <Field
            label="Final grade"
            hint={
              gradeLocked
                ? p.final_grade
                  ? "Locked until every requirement is approved. You can only clear the existing grade."
                  : "Locked until every requirement is approved."
                : "Encoded by the program's coordinator. Grading scale not yet confirmed (matrix E-2)."
            }
          >
            {/* With no grade yet there is nothing to clear, so the field is disabled while locked. */}
            <Input name="final_grade" defaultValue={p.final_grade ?? ""} maxLength={20} disabled={gradeLocked && !p.final_grade} />
          </Field>
          {gradeLocked && (
            <div className="rounded-lg bg-surface p-3 text-sm text-ink md:col-span-3">
              <p className="font-medium">The final grade unlocks when these requirements are approved:</p>
              <ul className="mt-1 list-disc pl-5 text-muted">
                {missingDocs.map((s) => (
                  <li key={s.id}>{s.code ? `${s.code} · ${s.title}` : s.title}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="md:col-span-3">
            <Field label="Presentation comments">
              <Textarea name="presentation_comments" defaultValue={p.presentation_comments ?? ""} maxLength={4000} />
            </Field>
          </div>
          <div className="md:col-span-3">
            <Field label="Grade notes">
              <Input name="grade_notes" defaultValue={p.grade_notes ?? ""} maxLength={1000} />
            </Field>
          </div>
          <div>
            <Button>Save</Button>
          </div>
        </form>
      </Card>
    </>
  );
}
