import { INTEGRITY_TEXT } from "@/lib/integrity-text";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button, Empty, Field, Flash, Input, Select, Textarea } from "@/components/ui/Form";
import { KeepDraft } from "@/components/ui/KeepDraft";
import { StepTracker } from "@/components/practicum/Tracker";
import { RequirementList } from "@/components/practicum/Requirements";
import { EvaluationView, VisitList } from "@/components/practicum/Evaluations";
import { Section, StaffLead, type Todo } from "@/components/practicum/StaffLead";
import { FormSheet, StatusText } from "@/components/practicum/StudentUi";
import { listCompanies, listCriteria, listProfiles, listSections } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { staffCovers } from "@/lib/access";
import { CLUSTER_LABEL, ENDORSEMENT_LABEL, MESSAGING_ENABLED, JOURNAL_STATUS, MOA_LABEL, STATUSES, STATUS_LABEL } from "@/lib/constants";
import { openForDisplay } from "@/lib/crypto";
import { loadPlacementBundle, missingRequirements } from "@/lib/practicum";
import { countTakes, getLatestAssessment, listRetakes } from "@/lib/recommend";
import { formatDate, type PageProps } from "@/lib/flash";
import { attachStepScan, encodeGrade, removeStepScan, reopenAssessment, reviewSubmission, setNewEndorsementAllowed, setQualified, toggleStep, updatePlacement } from "@/app/coordinator/actions";

export const dynamic = "force-dynamic";

export default async function CoordinatorStudentPage(props: PageProps & { params: Promise<{ id: string }> }) {
  const [params, searchParams] = await Promise.all([props.params, props.searchParams]);
  const me = await requireStaff();
  const b = await loadPlacementBundle(params.id);
  if (!b) notFound();

  // The access check and the page's pick-lists don't depend on each other: run them together.
  // Nothing is shown until the check has passed.
  const [covers, companies, advisers, supervisors, criteria, assessment, allSections, retakes, takes] = await Promise.all([
    staffCovers(me, b.placement.student_id),
    listCompanies(),
    listProfiles({ role: "faculty", activeOnly: true }),
    listProfiles({ role: "hte", activeOnly: true }),
    listCriteria(),
    getLatestAssessment(b.student.student_id),
    b.placement.term_id && b.student.program_id ? listSections({ termId: b.placement.term_id, programIds: [b.student.program_id] }) : Promise.resolve([]),
    listRetakes(b.student.student_id),
    countTakes(b.student.student_id),
  ]);
  const openRetake = retakes.find((r) => !r.usedAt) ?? null;
  if (!covers) notFound();
  const p = b.placement;
  const sectionName = allSections.find((s) => s.id === p.section_id)?.name ?? null;
  const back = `/coordinator/students/${p.id}`;
  // Owner decision C2: the grade is locked while any required document is not approved.
  const missingDocs = missingRequirements(b.requirements);
  const gradeLocked = missingDocs.length > 0;

  const toReview = b.requirements.filter((r) => r.latest?.status === "pending");
  const waitingRequests = b.endorsements.filter((e) => e.status === "requested");
  const todos: Todo[] = [
    ...toReview.map((r) => ({ label: `Review ${r.requirement.title}`, href: `#req-${r.requirement.id}` })),
    ...(waitingRequests.length ? [{ label: `Endorsement request${waitingRequests.length > 1 ? "s" : ""} waiting (${waitingRequests.length})`, href: "/coordinator/endorsements" }] : []),
    ...(!p.adviser_id ? [{ label: "Assign a practicum adviser", href: "#placement" }] : []),
    ...(p.company_id && !p.supervisor_id ? [{ label: "Assign the company supervisor", href: "#placement" }] : []),
    ...(!gradeLocked && p.adviser_eval && !p.final_grade && !p.integrity_failed.includes("grade") ? [{ label: "Encode the final grade", href: "#grade" }] : []),
  ];
  const docsApproved = b.requirements.length - missingDocs.length;

  return (
    <div className="space-y-8">
      <Flash searchParams={searchParams} />
      <StaffLead
        b={b}
        todos={todos}
        calm="Nothing is waiting for you on this student."
        extra={
          <p className="mt-4 text-sm text-white/80">
            Documents: {docsApproved} of {b.requirements.length} approved ·{" "}
            {p.integrity_failed.includes("grade") ? (
              `${INTEGRITY_TEXT} on the final grade`
            ) : p.final_grade ? (
              <>
                Final grade <strong className="text-white">{p.final_grade}</strong>
              </>
            ) : gradeLocked ? (
              "grade locked until all are approved"
            ) : (
              "grade can be encoded"
            )}
            {MESSAGING_ENABLED && (
              <>
                {" · "}
                <Link href={`/messages?with=${b.student.id}`} className="font-semibold text-white underline">
                  Message
                </Link>
              </>
            )}
          </p>
        }
      />

      <Section id="documents" title="Documents" help="Approve each upload, or return it with remarks the student will see.">
        <RequirementList items={b.requirements} reviewAction={reviewSubmission} placementId={p.id} back={back} />
      </Section>

      <Section id="placement" title="Placement">
        <FormSheet>
          {/* PRE-1: a mark and a filter only; it blocks nothing (the qualification rule differs per program). */}
          <form action={setQualified} className="mb-4 flex flex-wrap items-center gap-3 border-b border-border pb-4 text-sm">
            <input type="hidden" name="placement_id" value={p.id} />
            <input type="hidden" name="back" value={`${back}#placement`} />
            <input type="hidden" name="qualified" value={p.qualified_at ? "0" : "1"} />
            {p.qualified_at ? (
              <>
                <StatusText tone="green">Qualified for the practicum since {formatDate(p.qualified_at)}</StatusText>
                <Button variant="secondary" confirm="Remove the qualified mark?">
                  Undo
                </Button>
              </>
            ) : (
              <>
                <span className="text-muted">Not yet marked qualified for the practicum.</span>
                <Button variant="secondary">Mark qualified</Button>
              </>
            )}
          </form>
          <form action={updatePlacement} className="grid gap-3 md:grid-cols-3">
            <KeepDraft id="placement" selects />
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
            <Field label="Company">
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
            <Field label="Company supervisor" hint={p.company_id ? undefined : "Save the company first, then pick its supervisor."}>
              <Select name="supervisor_id" defaultValue={p.supervisor_id ?? ""}>
                <option value="">Unassigned</option>
                {supervisors
                  .filter((s) => s.rep_id && p.company_id && s.company_id === p.company_id)
                  .map((s) => (
                    <option key={s.id} value={s.rep_id!}>
                      {s.full_name}
                    </option>
                  ))}
              </Select>
            </Field>
            <Field label="Section" hint={allSections.length ? undefined : "No sections this term yet: add them on the Sections page."}>
              <Select name="section_id" defaultValue={p.section_id ?? ""}>
                <option value="">No section</option>
                {allSections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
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
            <Field label="Required hours" hint={b.program?.required_hours ? `Program default: ${b.program.required_hours} h` : "No program default set yet."}>
              <Input type="number" name="required_hours" min={1} defaultValue={p.required_hours ?? ""} />
            </Field>
            <div className="flex flex-wrap items-center gap-3 md:col-span-3">
              <Button>Save placement</Button>
              {p.acceptance_confirmed_at && <StatusText tone="green">Company confirmed the acceptance on {formatDate(p.acceptance_confirmed_at)}</StatusText>}
            </div>
          </form>
        </FormSheet>
      </Section>

      <Section id="checklist" title="Checklist" help="Tick plain steps as they happen. Documents tick themselves when approved, and steps marked “updates automatically” follow the records.">
        <FormSheet>
          <StepTracker steps={b.steps} toggleAction={toggleStep} scanActions={{ attach: attachStepScan, remove: removeStepScan }} placementId={p.id} />
        </FormSheet>
      </Section>

      <Section id="grade" title="Presentation and final grade">
        <FormSheet>
          <p className="mb-3 text-sm text-ink">
            Adviser&apos;s evaluation:{" "}
            {p.integrity_failed.includes("adviser_eval") ? (
              <span className="font-semibold text-brand">{INTEGRITY_TEXT}</span>
            ) : p.adviser_eval ? (
              <strong>
                {p.adviser_eval}
                {p.adviser_eval_notes ? ` · ${p.adviser_eval_notes}` : ""}
              </strong>
            ) : (
              <span className="text-muted">not submitted yet</span>
            )}
          </p>
          {p.integrity_failed.some((g) => g !== "adviser_eval") && (
            <p role="alert" className="mb-3 text-sm font-semibold text-brand">
              {INTEGRITY_TEXT}: the saved {p.integrity_failed.filter((g) => g !== "adviser_eval").join(" and ")} was changed outside the system. Saving is blocked until the administrator restores it from a backup.
            </p>
          )}
          <form action={encodeGrade} className="grid gap-3 md:grid-cols-3">
            <KeepDraft id="grade" />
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
                me.role !== "coordinator" || !me.coordinator_id
                  ? "Encoded by the program's coordinator. Administrators can view it here but not change it."
                  : gradeLocked
                    ? p.final_grade
                      ? "Locked until every document is approved. You can only clear the existing grade."
                      : "Locked until every document is approved."
                    : "Encoded by the program's coordinator. The grading scale is not confirmed yet."
              }
            >
              {/* With no grade yet there is nothing to clear, so the field is disabled while locked. */}
              <Input name="final_grade" defaultValue={p.final_grade ?? ""} maxLength={20} disabled={me.role !== "coordinator" || !me.coordinator_id || (gradeLocked && !p.final_grade)} />
            </Field>
            {gradeLocked && (
              <div className="rounded-lg bg-surface p-3 text-sm text-ink md:col-span-3">
                <p className="font-medium">The final grade unlocks when these documents are approved:</p>
                <ul className="mt-1 list-disc pl-5 text-muted">
                  {missingDocs.map((s) => (
                    <li key={s.id}>
                      <a href={`#req-${s.id}`} className="hover:text-action hover:underline">
                        {s.title}
                      </a>
                    </li>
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
              <Button confirm={`Save the presentation details and grade for ${b.student.full_name}? A new grade is sent to the student right away.`}>Save</Button>
            </div>
          </form>
        </FormSheet>
      </Section>

      <Section id="records" title="Journals, visits and evaluations" help="Read only. Advisers and company supervisors review these.">
        <div className="grid gap-5 lg:grid-cols-2">
          <FormSheet>
            <h3 className="mb-1 text-sm font-bold text-ink">Time record and journals</h3>
            <p className="mb-2 text-xs text-muted">
              {b.timeRecords.length} days logged · {b.hours.toFixed(1)} h approved by the company supervisor · {b.pendingHours.toFixed(1)} h waiting
            </p>
            {b.journals.length === 0 ? (
              <Empty>No journals.</Empty>
            ) : (
              <ul className="divide-y divide-border text-sm">
                {b.journals.map((j) => (
                  <li key={j.id} className="flex flex-wrap justify-between gap-2 py-1.5">
                    <span>Week of {formatDate(j.week_date)}</span>
                    <StatusText tone={j.status === "acknowledged" ? "green" : j.status === "returned" || j.rep_status === "rejected" ? "red" : "neutral"}>
                      {j.rep_status === "rejected" && j.status === "submitted" ? "Rejected by the supervisor" : JOURNAL_STATUS[j.status][0]}
                    </StatusText>
                  </li>
                ))}
              </ul>
            )}
          </FormSheet>
          <FormSheet>
            <h3 className="mb-2 text-sm font-bold text-ink">Adviser visits ({b.visits.length})</h3>
            <VisitList visits={b.visits} />
          </FormSheet>
          <FormSheet>
            <h3 className="mb-2 text-sm font-bold text-ink">Company supervisor&apos;s evaluation of the student</h3>
            <EvaluationView evaluation={b.evaluations.find((e) => e.kind === "performance")} criteria={criteria} emptyText="Not submitted yet." />
          </FormSheet>
          <FormSheet>
            <h3 className="mb-2 text-sm font-bold text-ink">Student&apos;s rating of the company</h3>
            <EvaluationView evaluation={b.evaluations.find((e) => e.kind === "host")} criteria={criteria} emptyText="Not submitted yet." />
          </FormSheet>
        </div>
      </Section>

      <Section id="student" title="Student details">
        <div className="grid gap-5 lg:grid-cols-3">
          <FormSheet>
            <h3 className="mb-2 text-sm font-bold text-ink">Contact</h3>
            <dl className="space-y-1.5 text-sm">
              <Row label="Student no." value={b.student.student_no} />
              <Row label="Section" value={sectionName} />
              <Row label="Email" value={b.student.email} />
              {/* Contact details are for reaching the student: the coordinator and the adviser only, not the admin (aike, 2026-12-13). */}
              {me.role === "coordinator" && (
                <>
                  <Row label="Mobile" value={openForDisplay(b.student.phone_enc)} />
                  <Row label="Guardian" value={openForDisplay(b.student.guardian_enc)} />
                </>
              )}
            </dl>
          </FormSheet>
          <FormSheet>
            <h3 id="endorsements" className="mb-2 scroll-mt-24 text-sm font-bold text-ink">Endorsements</h3>
            {/* PRE-14 (aike, 2026-12-13): a placed student's request form stays greyed out until opened here. */}
            {p.company_id && (
              <form action={setNewEndorsementAllowed} className="mb-3 flex flex-wrap items-center gap-3 border-b border-border pb-3 text-sm">
                <input type="hidden" name="placement_id" value={p.id} />
                <input type="hidden" name="allow" value={p.new_endorsement_allowed ? "0" : "1"} />
                {p.new_endorsement_allowed ? (
                  <>
                    <StatusText tone="amber">The student may request a new endorsement.</StatusText>
                    <Button variant="secondary">Close new requests</Button>
                  </>
                ) : (
                  <>
                    <span className="text-muted">Placed, so new requests are closed.</span>
                    <Button variant="secondary" confirm="Let this student request a new endorsement? Use it when the placement changes.">
                      Allow a new request
                    </Button>
                  </>
                )}
              </form>
            )}
            {b.endorsements.length === 0 ? (
              <Empty>No endorsement requests.</Empty>
            ) : (
              <ul className="divide-y divide-border text-sm">
                {b.endorsements.map((e) => (
                  <li key={e.id} className="flex flex-wrap items-baseline justify-between gap-2 py-1.5">
                    <span>
                      {e.company_name} {e.reference_no && <span className="text-xs text-muted">{e.reference_no}</span>}
                    </span>
                    <StatusText tone={ENDORSEMENT_LABEL[e.status][1]}>{ENDORSEMENT_LABEL[e.status][0]}</StatusText>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/coordinator/endorsements" className="mt-2 inline-block text-xs font-semibold text-action">
              Go to endorsement requests
            </Link>
          </FormSheet>
          <FormSheet>
            <h3 className="mb-2 text-sm font-bold text-ink">Skill assessment</h3>
            {assessment.state === "ok" ? (
              <ul className="divide-y divide-border text-sm">
                {Object.entries(assessment.result.scores).map(([k, v]) => (
                  <li key={k} className="flex justify-between gap-2 py-1">
                    <span className="text-muted">{CLUSTER_LABEL[k] ?? k}</span>
                    <span className="font-semibold">{v.toFixed(1)} / 5</span>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>{assessment.state === "tampered" ? "The stored result failed its integrity check." : "Not taken yet."}</Empty>
            )}
            {/* ASM-5: one take; the coordinator reopens it for an unforeseen problem, with a reason. */}
            {takes > 0 && (
              <p className="mt-3 text-xs text-muted">
                Taken {takes === 1 ? "once" : `${takes} times`}
                {assessment.state === "ok" && `, last on ${formatDate(assessment.result.takenAt)}`}. Every take is kept.
              </p>
            )}
            {retakes.length > 0 && (
              <ul className="mt-2 space-y-1 text-xs text-muted">
                {retakes.map((r) => (
                  <li key={r.id}>
                    Reopened {formatDate(r.openedAt)}: {r.reason} {r.usedAt ? `(retaken ${formatDate(r.usedAt)})` : <StatusText tone="amber">(waiting for the student)</StatusText>}
                  </li>
                ))}
              </ul>
            )}
            {assessment.state === "ok" && !openRetake && (
              <form action={reopenAssessment} className="mt-3 space-y-2 border-t border-border pt-3">
                <input type="hidden" name="placement_id" value={p.id} />
                <Field label="Reopen for a retake" hint="Only if something went wrong: the internet dropped, the scale was misread, the instructions were unclear. Not to raise a score.">
                  <Input name="reason" required minLength={3} maxLength={300} placeholder="What went wrong" />
                </Field>
                <Button variant="secondary">Reopen the assessment</Button>
              </form>
            )}
          </FormSheet>
        </div>
      </Section>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="grid grid-cols-[96px_1fr] gap-2">
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0 break-words text-ink">{value || "—"}</dd>
    </div>
  );
}
