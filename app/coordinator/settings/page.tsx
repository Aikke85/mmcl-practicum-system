import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { KeepDraft } from "@/components/ui/KeepDraft";
import { Pill } from "@/components/ui/Pill";
import { Button, Empty, Field, Flash, Input, Select, SourceNote, Table, Td, Textarea } from "@/components/ui/Form";
import { db, listAdviserForms, listCriteria, listPrograms, listStages } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { removeAdviserForm, removeStageTemplate, uploadAdviserForm, uploadStageTemplate } from "@/app/coordinator/forms-actions";
import { CLUSTERS, PHASES, PHASE_LABEL } from "@/lib/constants";
import { AUTO_KEYS, listTerms } from "@/lib/practicum";
import { getAssessmentForProgram } from "@/lib/recommend";
import { formatDate, type PageProps } from "@/lib/flash";
import { saveAssessment, saveCriterion, saveDepartment, saveProgram, saveStage, saveTerm, setCurrentTerm } from "@/app/coordinator/actions";
import type { Department, Program, Stage } from "@/lib/types";

export const dynamic = "force-dynamic";

const TABS = {
  programs: "Programs and terms",
  checklist: "Checklist and documents",
  "adviser-forms": "Adviser forms",
  evaluation: "Evaluation criteria",
  assessment: "Skill assessment",
};

function ActiveSelect({ value }: { value?: boolean }) {
  return (
    <Select aria-label="Visibility" name="active" defaultValue={value === false ? "0" : "1"}>
      <option value="1">Active</option>
      <option value="0">Hidden</option>
    </Select>
  );
}

function StageForm({ stage, programs, lockedProgram }: { stage?: Stage; programs: Program[]; lockedProgram: string | null }) {
  return (
    <form action={saveStage} className="grid gap-2 md:grid-cols-4">
      <KeepDraft id={stage ? `stage-${stage.id}` : "stage-new"} selects />
      {stage && <input type="hidden" name="id" value={stage.id} />}
      <Field label="Title">
        <Input name="title" required defaultValue={stage?.title} maxLength={200} />
      </Field>
      <Field label="Type">
        <Select name="requires_file" defaultValue={stage?.requires_file ? "1" : "0"}>
          <option value="1">Document the student uploads</option>
          <option value="0">Step (ticked or automatic)</option>
        </Select>
      </Field>
      <Field label="Phase">
        <Select name="phase" defaultValue={stage?.phase ?? "pre"}>
          {PHASES.map((p) => (
            <option key={p} value={p}>
              {PHASE_LABEL[p]}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Applies to">
        {lockedProgram ? (
          <>
            <input type="hidden" name="program_id" value={lockedProgram} />
            <Input value={programs.find((p) => p.id === lockedProgram)?.code ?? ""} disabled />
          </>
        ) : (
          <Select name="program_id" defaultValue={stage?.program_id ?? ""}>
            <option value="">All programs</option>
            {programs.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Form code">
        <Input name="code" defaultValue={stage?.code ?? ""} maxLength={40} />
      </Field>
      <Field label="Responsible / reviewer">
        <Input name="responsible" defaultValue={stage?.responsible ?? ""} maxLength={150} />
      </Field>
      <Field label="Done when (steps)">
        <Select name="auto_key" defaultValue={stage?.auto_key ?? ""}>
          {AUTO_KEYS.map((k) => (
            <option key={k.key} value={k.key}>
              {k.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Signed original kept on paper?">
        <Select name="physical_original" defaultValue={stage?.physical_original ? "1" : "0"}>
          <option value="0">No</option>
          <option value="1">Yes, upload a scan</option>
        </Select>
      </Field>
      <div className="md:col-span-2">
        <Field label="Description">
          <Input name="description" defaultValue={stage?.description ?? ""} maxLength={500} />
        </Field>
      </div>
      <Field label="Order">
        <Input type="number" name="sort" defaultValue={stage?.sort ?? 0} />
      </Field>
      <Field label="Visibility">
        <ActiveSelect value={stage?.active} />
      </Field>
      <div className="md:col-span-2">
        <Field label="Source">
          <Input name="source" defaultValue={stage?.source ?? ""} maxLength={300} />
        </Field>
      </div>
      <Field label="Evidence status">
        <Input name="verification" defaultValue={stage?.verification ?? ""} maxLength={200} />
      </Field>
      <div className="flex items-end">
        <Button>{stage ? "Save" : "Add item"}</Button>
      </div>
    </form>
  );
}

function ProgramForm({ program, departments }: { program?: Program; departments: Department[] }) {
  return (
    <form action={saveProgram} className="grid gap-2 md:grid-cols-4">
      <KeepDraft id={program ? `program-${program.id}` : "program-new"} selects />
      {program && <input type="hidden" name="id" value={program.id} />}
      <Field label="Code">
        <Input name="code" required defaultValue={program?.code} maxLength={20} />
      </Field>
      <Field label="Name">
        <Input name="name" required defaultValue={program?.name} maxLength={200} />
      </Field>
      <Field label="Department / college">
        <Select name="department_id" defaultValue={program?.department_id ?? ""} required>
          <option value="" disabled>
            Choose
          </option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.code} · {d.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Skill assessment enabled">
        <Select name="sba_eligible" defaultValue={program?.sba_eligible ? "1" : "0"}>
          <option value="1">Yes</option>
          <option value="0">No</option>
        </Select>
      </Field>
      <Field label="Required hours">
        <Input type="number" name="required_hours" min={0} defaultValue={program?.required_hours ?? ""} />
      </Field>
      <Field label="Hours source">
        <Input name="hours_source" defaultValue={program?.hours_source ?? ""} maxLength={300} />
      </Field>
      <Field label="Max open endorsement requests">
        <Input type="number" name="max_preferred_hte" min={1} defaultValue={program?.max_preferred_hte ?? 3} />
      </Field>
      <Field label="Endorsement limit source">
        <Input name="max_preferred_hte_source" defaultValue={program?.max_preferred_hte_source ?? ""} maxLength={300} />
      </Field>
      <Field label="Lock uploads by phase" hint="Later-phase documents open once the earlier phase's are approved.">
        <Select name="phase_lock" defaultValue={program?.phase_lock === false ? "0" : "1"}>
          <option value="1">Yes</option>
          <option value="0">No</option>
        </Select>
      </Field>
      <Field label="Phase lock source">
        <Input name="phase_lock_source" defaultValue={program?.phase_lock_source ?? ""} maxLength={300} placeholder="Project default for testing" />
      </Field>
      <div className="flex items-end">
        <Button>{program ? "Save" : "Add program"}</Button>
      </div>
    </form>
  );
}

export default async function SettingsPage(props: PageProps) {
  const searchParams = await props.searchParams;
  // Settings hold the school's mandates, so only an administrator opens them (owner decision 2026-11-10).
  const me = await requireRole("admin");
  const isAdmin = me.role === "admin";
  const rawTab = searchParams?.tab ?? "programs";
  const tab = (rawTab in TABS ? rawTab : "programs") as keyof typeof TABS;
  const [programs, terms, stages, criteria, { data: deptRows }, adviserForms] = await Promise.all([
    listPrograms(),
    listTerms(),
    listStages(),
    listCriteria(),
    db().from("department").select("*").order("code"),
    listAdviserForms(),
  ]);
  const departments: Department[] = (deptRows ?? []).map((d) => ({ id: d.department_id, name: d.name, code: d.code }));
  const code = new Map(programs.map((p) => [p.id, p.code]));
  const visibleStages = stages.filter((s) => isAdmin || s.program_id === null || s.program_id === me.program_id);
  const assessmentPrograms = programs.filter((p) => isAdmin || p.id === me.program_id);
  const assessments = await Promise.all(assessmentPrograms.map(async (p) => ({ program: p, assessment: await getAssessmentForProgram(p.id) })));

  return (
    <>
      <Flash searchParams={searchParams} />
      <p className="rounded-lg border border-warn/20 bg-warn-soft px-4 py-2.5 text-xs text-warn">
        These settings were pre-filled from the reference documents. Each row shows its source and evidence status. The 2016 IRR has not been confirmed as
        current, and most practice evidence covers only some programs, so review and adjust these before real use.
      </p>
      <div className="flex flex-wrap gap-2">
        {Object.entries(TABS).map(([k, v]) => (
          <Link
            key={k}
            href={`/coordinator/settings?tab=${k}`}
            aria-current={tab === k ? "page" : undefined}
            className={`inline-flex min-h-10 items-center rounded-full px-4 py-1.5 text-xs font-semibold ${tab === k ? "bg-action text-white" : "border border-border bg-white text-ink hover:bg-surface"}`}
          >
            {v}
          </Link>
        ))}
      </div>

      {tab === "programs" && (
        <>
          {!isAdmin && <p className="text-xs text-muted">Only an administrator can change departments, programs and terms.</p>}
          <Card title="Departments">
            {departments.length === 0 ? (
              <Empty>No departments yet.</Empty>
            ) : isAdmin ? (
              // Each department can be renamed in place (it used to be add-only).
              <ul className="divide-y divide-border">
                {departments.map((d) => (
                  <li key={d.id} className="py-2">
                    <form action={saveDepartment} className="grid gap-2 md:grid-cols-[120px_1fr_auto]">
                      <input type="hidden" name="id" value={d.id} />
                      <Input aria-label={`Code of ${d.name}`} name="code" required defaultValue={d.code} maxLength={20} />
                      <Input aria-label={`Name of ${d.code}`} name="name" required defaultValue={d.name} maxLength={200} />
                      <Button variant="secondary">Save</Button>
                    </form>
                  </li>
                ))}
              </ul>
            ) : (
              <Table head={["Code", "Name"]}>
                {departments.map((d) => (
                  <tr key={d.id}>
                    <Td className="font-medium text-ink">{d.code}</Td>
                    <Td>{d.name}</Td>
                  </tr>
                ))}
              </Table>
            )}
            {isAdmin && (
              <form action={saveDepartment} className="mt-4 grid gap-2 md:grid-cols-[120px_1fr_auto]">
                <KeepDraft id="department-new" />
                <Input aria-label="Department code" name="code" required placeholder="Code" maxLength={20} />
                <Input aria-label="Department or college name" name="name" required placeholder="Department or college name" maxLength={200} />
                <Button>Add department</Button>
              </form>
            )}
          </Card>
          <Card title="Programs">
            <div className="space-y-4">
              {programs.map((p) => (
                <details key={p.id} className="rounded-xl border border-border p-4">
                  <summary className="cursor-pointer text-sm">
                    <span className="font-semibold text-ink">{p.code}</span> · {p.name} · {p.required_hours ? `${p.required_hours} h` : "hours not set"}
                    {p.sba_eligible ? " · skill assessment on" : ""}
                    <br />
                    <SourceNote source={p.hours_source} />
                  </summary>
                  {isAdmin && (
                    <div className="mt-3">
                      <ProgramForm program={p} departments={departments} />
                    </div>
                  )}
                </details>
              ))}
              {isAdmin && (
                <div className="rounded-xl border border-dashed border-border p-4">
                  <p className="mb-2 text-xs font-semibold text-ink">Add a program</p>
                  <ProgramForm departments={departments} />
                </div>
              )}
            </div>
          </Card>
          <Card title="Terms">
            {terms.length === 0 ? (
              <Empty>No terms yet.</Empty>
            ) : (
            <Table head={["Term", "Dates", "Current", ""]}>
              {terms.map((t) => (
                <tr key={t.id}>
                  <Td className="font-medium text-ink">{t.name}</Td>
                  <Td>
                    {formatDate(t.starts_on)} to {formatDate(t.ends_on)}
                  </Td>
                  <Td>{t.is_current && <Pill tone="green">Current</Pill>}</Td>
                  <Td>
                    {isAdmin && !t.is_current && (
                      <form action={setCurrentTerm}>
                        <input type="hidden" name="id" value={t.id} />
                        <Button variant="secondary" pendingText="Switching…" confirm={`Make ${t.name} the current term? Every portal will switch to this term.`}>
                          Make current
                        </Button>
                      </form>
                    )}
                  </Td>
                </tr>
              ))}
            </Table>
            )}
            {isAdmin && (
              <form action={saveTerm} className="mt-4 grid gap-2 md:grid-cols-5">
                <KeepDraft id="term-new" selects />
                <Field label="New term name">
                  <Input name="name" required placeholder="AY 2026-2027 Term 2" maxLength={80} />
                </Field>
                <Field label="Starts">
                  <Input type="date" name="starts_on" />
                </Field>
                <Field label="Ends">
                  <Input type="date" name="ends_on" />
                </Field>
                <Field label="Make it current?">
                  <Select name="is_current" defaultValue="0">
                    <option value="0">No</option>
                    <option value="1">Yes</option>
                  </Select>
                </Field>
                <div className="flex items-end">
                  <Button>Add term</Button>
                </div>
              </form>
            )}
          </Card>
        </>
      )}

      {tab === "checklist" && (
        <Card title="Checklist and documents">
          <p className="mb-4 text-xs text-muted-light">
            Each item shows on the student&apos;s tracker. Documents are uploaded by the student and reviewed; steps are ticked by the coordinator or follow the
            records automatically. &quot;All programs&quot; items apply everywhere{isAdmin ? "" : " and only an administrator can change them"}.
          </p>
          <div className="space-y-3">
            {visibleStages.map((s) => (
              <details key={s.id} className="rounded-xl border border-border p-3">
                <summary className="cursor-pointer text-sm">
                  <span className={s.active ? "font-medium text-ink" : "text-muted-light line-through"}>
                    {s.code ? `${s.code} · ` : ""}
                    {s.title}
                  </span>{" "}
                  <span className="text-xs text-muted">
                    · {s.requires_file ? "document" : "step"} · {PHASE_LABEL[s.phase]} · {s.program_id ? code.get(s.program_id) : "All programs"}
                  </span>
                  <br />
                  <SourceNote source={s.source} verification={s.verification} />
                </summary>
                {(isAdmin || s.program_id === me.program_id) && (
                  <div className="mt-3">
                    <StageForm stage={s} programs={programs} lockedProgram={isAdmin ? null : me.program_id} />
                  </div>
                )}
                {isAdmin && (
                  // Blank form for this item. Coordinators download it or send it from /coordinator/checklist.
                  <div className="mt-3 rounded-lg bg-surface p-3">
                    <p className="text-xs font-medium text-ink">Blank form</p>
                    {s.template_name ? (
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                        <a href={`/api/templates/${s.id}`} className="font-semibold text-action hover:underline">
                          {s.template_name}
                        </a>
                        <form action={removeStageTemplate}>
                          <input type="hidden" name="stage_id" value={s.id} />
                          <Button variant="danger" pendingText="Removing…" confirm="Remove this form? Coordinators will no longer be able to download it." className="min-h-11 sm:!min-h-9 !px-3 !py-1 text-xs">
                            Remove
                          </Button>
                        </form>
                      </div>
                    ) : (
                      <p className="mt-1 text-[11px] text-muted-light">None yet. Upload the school&apos;s blank form so coordinators can download and send it.</p>
                    )}
                    <form action={uploadStageTemplate} className="mt-2 flex flex-wrap items-center gap-2">
                      <input type="hidden" name="stage_id" value={s.id} />
                      <Input aria-label={`Blank form for ${s.title}`} type="file" name="file" required accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" className="max-w-xs" />
                      <Button variant="secondary" pendingText="Uploading…">
                        {s.template_name ? "Replace form" : "Upload form"}
                      </Button>
                    </form>
                    <p className="mt-1 text-[11px] text-muted-light">PDF, Word, JPG or PNG, up to 4 MB.</p>
                  </div>
                )}
              </details>
            ))}
            <div className="rounded-xl border border-dashed border-border p-4">
              <p className="mb-2 text-xs font-semibold text-ink">Add an item</p>
              <StageForm programs={programs} lockedProgram={isAdmin ? null : me.program_id} />
            </div>
          </div>
        </Card>
      )}

      {tab === "adviser-forms" && (
        // Adviser forms (DUR-20, aike 2026-12-07): kept apart from the checklist, which is the student's tracker.
        <Card title="Adviser forms">
          <p className="mb-4 text-xs text-muted-light">
            Blank forms the practicum adviser fills in themselves. Advisers download them from Forms in their menu; coordinators can send them. Students
            never see these. The students&apos; forms stay on their checklist items.
          </p>
          {adviserForms.length === 0 ? (
            <Empty>No adviser forms yet.</Empty>
          ) : (
            <ul className="mb-4 divide-y divide-border rounded-xl border border-border">
              {adviserForms.map((f) => (
                <li key={f.id} className="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5 text-sm">
                  <div className="min-w-0">
                    <a href={`/api/adviser-forms/${f.id}`} className="font-semibold text-action hover:underline">
                      {f.name}
                    </a>
                    <p className="text-[11px] text-muted-light">
                      {f.program_id ? code.get(f.program_id) : "All programs"} · {f.file_name}
                    </p>
                  </div>
                  <form action={removeAdviserForm}>
                    <input type="hidden" name="form_id" value={f.id} />
                    <Button variant="danger" pendingText="Removing…" confirm="Remove this adviser form? Advisers will no longer be able to download it." className="min-h-11 sm:!min-h-9 !px-3 !py-1 text-xs" aria-label={`Remove ${f.name}`}>
                      Remove
                    </Button>
                  </form>
                </li>
              ))}
            </ul>
          )}
          <form action={uploadAdviserForm} className="grid gap-3 rounded-xl border border-dashed border-border p-4 sm:grid-cols-2">
            <KeepDraft id="adviser-form" selects />
            <p className="text-xs font-semibold text-ink sm:col-span-2">Add an adviser form</p>
            <Field label="Form name">
              <Input name="name" required maxLength={150} placeholder="e.g. Company visit report" />
            </Field>
            <Field label="For">
              <Select name="program_id" defaultValue="">
                <option value="">All programs</option>
                {programs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="File">
              <Input type="file" name="file" required accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" />
            </Field>
            <div className="flex items-end">
              <Button pendingText="Uploading…">Add form</Button>
            </div>
            <p className="text-[11px] text-muted-light sm:col-span-2">PDF, Word, JPG or PNG, up to 4 MB.</p>
          </form>
        </Card>
      )}

      {tab === "evaluation" && (
        <Card title="Evaluation criteria">
          <p className="mb-4 text-xs text-muted-light">
            Performance criteria are rated by the company supervisor; host criteria by the student. Replace the placeholders with the items on the current forms. Statements with the same section appear under that heading, each section with its own comment box on the student&apos;s form.
            {isAdmin ? "" : " Only an administrator can change them."}
          </p>
          <div className="space-y-2">
            {criteria.map((c) =>
              isAdmin ? (
                <form key={c.id} action={saveCriterion} className="grid gap-2 rounded-lg border border-border p-2 md:grid-cols-[130px_160px_1fr_70px_1fr_110px_auto]">
                  <input type="hidden" name="id" value={c.id} />
                  <div className="space-y-1">
                    <span className="block text-[11px] font-medium text-muted md:hidden">Type</span>
                    <Select aria-label="Criterion type" name="kind" defaultValue={c.kind}>
                      <option value="performance">Performance</option>
                      <option value="host">Host</option>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <span className="block text-[11px] font-medium text-muted md:hidden">Section</span>
                    <Input aria-label="Section" name="section" defaultValue={c.section ?? ""} placeholder="Section (optional)" maxLength={120} />
                  </div>
                  <div className="space-y-1">
                    <span className="block text-[11px] font-medium text-muted md:hidden">Criterion</span>
                    <Input aria-label="Criterion" name="label" defaultValue={c.label} required maxLength={300} />
                  </div>
                  <div className="space-y-1">
                    <span className="block text-[11px] font-medium text-muted md:hidden">Sort order</span>
                    <Input aria-label="Sort order" type="number" name="sort" defaultValue={c.sort} />
                  </div>
                  <div className="space-y-1">
                    <span className="block text-[11px] font-medium text-muted md:hidden">Source</span>
                    <Input aria-label="Source" name="source" defaultValue={c.source ?? ""} placeholder="Source" maxLength={300} />
                  </div>
                  <div className="space-y-1">
                    <span className="block text-[11px] font-medium text-muted md:hidden">Status</span>
                    <ActiveSelect value={c.active} />
                  </div>
                  <Button variant="secondary">Save</Button>
                </form>
              ) : (
                <p key={c.id} className="rounded-lg border border-border px-3 py-2 text-sm">
                  <span className="text-muted">{c.kind}{c.section ? ` · ${c.section}` : ""}</span> · {c.label}
                </p>
              ),
            )}
            {isAdmin && (
              <form action={saveCriterion} className="grid gap-2 rounded-lg border border-dashed border-border p-2 md:grid-cols-[130px_160px_1fr_70px_1fr_110px_auto]">
                <KeepDraft id="criterion-new" selects />
                <Select aria-label="Criterion type" name="kind" defaultValue="performance">
                  <option value="performance">Performance</option>
                  <option value="host">Host</option>
                </Select>
                <Input aria-label="New criterion section" name="section" placeholder="Section (optional)" maxLength={120} />
                <Input aria-label="New criterion" name="label" placeholder="New criterion" required maxLength={300} />
                <Input aria-label="Sort order" type="number" name="sort" defaultValue={0} />
                <Input aria-label="Source" name="source" placeholder="Source" maxLength={300} />
                <ActiveSelect />
                <Button>Add</Button>
              </form>
            )}
          </div>
        </Card>
      )}

      {tab === "assessment" && (
        <Card title="Skill assessment items">
          <p className="mb-4 text-xs text-muted-light">
            One item per line, as <code>cluster: statement</code>. Cluster keys: {CLUSTERS.map((c) => `${c.key} (${c.label})`).join(", ")}. The clusters follow the
            TOPCIT areas named in the manuscript; seeded items are placeholders until the validated instrument is approved. Students only see the assessment
            when their program has it enabled.
          </p>
          <div className="space-y-4">
            {assessments.map(({ program, assessment }) => (
              <details key={program.id} className="rounded-xl border border-border p-4" open={assessments.length === 1}>
                <summary className="cursor-pointer text-sm">
                  <span className="font-semibold text-ink">{program.code}</span> · {assessment ? `${assessment.items.length} items` : "no assessment yet"}
                  {!program.sba_eligible && " · assessment disabled for this program"}
                </summary>
                <form action={saveAssessment} className="mt-3 space-y-2">
                  <KeepDraft id={`assessment-${program.id}`} />
                  <input type="hidden" name="program_id" value={program.id} />
                  {assessment && <input type="hidden" name="assessment_id" value={assessment.id} />}
                  <Input aria-label="Assessment title" name="title" defaultValue={assessment?.title ?? `${program.code} skill assessment`} maxLength={200} />
                  <Textarea
                    aria-label="Assessment items, one per line"
                    name="items"
                    rows={10}
                    maxLength={8000}
                    defaultValue={(assessment?.items ?? []).map((i) => `${i.cluster}: ${i.prompt}`).join("\n")}
                    placeholder={"software: I can build a working application from a written requirement."}
                  />
                  <Input aria-label="Source of the items" name="source" defaultValue={assessment?.source ?? ""} placeholder="Source of the items" maxLength={300} />
                  <Button>Save assessment</Button>
                </form>
              </details>
            ))}
          </div>
        </Card>
      )}
    </>
  );
}
