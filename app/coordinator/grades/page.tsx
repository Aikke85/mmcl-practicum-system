import { INTEGRITY_TEXT } from "@/lib/integrity-text";
import Link from "next/link";
import { Download } from "lucide-react";
import { BUTTON, BUTTON_BASE } from "@/components/ui/button-styles";
import { Card } from "@/components/ui/Card";
import { Button, Empty, Flash, Input, Select, Table, Td } from "@/components/ui/Form";
import { GradeSheetSave } from "@/components/practicum/GradeSheetSave";
import { saveGradeSheet } from "@/app/coordinator/actions";
import { coordinatorGradeSheet, filterStudentRows } from "@/lib/coordinator";
import { listPrograms, listSections } from "@/lib/db";
import { MAX_GRADE } from "@/lib/grade-rules";
import type { PageProps } from "@/lib/flash";

export const dynamic = "force-dynamic";

// After a save, each changed row says what happened (?r=<placement>:<code>,...).
const RESULT: Record<string, { text: string; tone: string }> = {
  saved: { text: "Saved", tone: "text-success" },
  locked: { text: "Not saved: documents still missing", tone: "text-brand" },
  not_coordinator: { text: "Not saved: only the program's coordinator encodes grades", tone: "text-brand" },
  too_long: { text: `Not saved: at most ${MAX_GRADE} characters`, tone: "text-brand" },
  integrity: { text: "Not saved: integrity check failed", tone: "text-brand" },
  error: { text: "Not saved: the database refused it", tone: "text-brand" },
};

// The class grade sheet: IRR p.4 row 5 has the coordinator encode letter grades, from the
// consolidated evaluations, into the Official Grade Sheet. Until now that was one student at a time.
export default async function CoordinatorGradesPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const { me, term, rows: allRows } = await coordinatorGradeSheet();
  const isAdmin = me.role === "admin";
  // Section filter (DUR-2): a section id, "none", or empty for every student.
  const section = searchParams?.section ?? "";
  const [sections, programs] = term?.is_current ? await Promise.all([listSections({ termId: term.id, programIds: isAdmin ? null : [me.program_id ?? ""] }), listPrograms()]) : [[], []];
  const codeOf = new Map(programs.map((p) => [p.id, p.code]));
  const rows = filterStudentRows(allRows, { section });
  const canEncode = me.role === "coordinator" && Boolean(me.coordinator_id);
  const results = new Map(
    (searchParams?.r ?? "")
      .split(",")
      .map((x) => x.split(":"))
      .filter((x) => x.length === 2) as [string, string][],
  );

  const download = (
    <a href={`/api/export/grades${section ? `?section=${encodeURIComponent(section)}` : ""}`} className={`${BUTTON_BASE} ${BUTTON.secondary} whitespace-nowrap`} download aria-label="Download grade sheet (CSV)">
      <Download className="h-4 w-4" aria-hidden="true" />
      <span className="sm:hidden">Download CSV</span>
      <span className="hidden sm:inline">Download grade sheet (CSV)</span>
    </a>
  );

  return (
    <>
    <Flash searchParams={searchParams} />
    <Card title={`Students (${rows.length})`} action={download}>
      <p className="mb-1 text-sm text-muted">
        {term ? `${term.name}. ` : ""}Final grades for every student in {me.role === "admin" ? "every program" : "your program"}. A grade can be set once every required document is approved; clearing one is
        always allowed. The presentation score is edited on the student&apos;s page.
      </p>
      <p className="mb-4 text-xs text-muted-light">Project layout, not the official grade sheet template (not provided yet). The grading scale is not confirmed, so the grade is free text.</p>
      {!canEncode && <p className="mb-4 rounded-lg border border-warn/20 bg-warn-soft px-4 py-2.5 text-sm text-warn">Only the program&apos;s practicum coordinator encodes final grades. You can view and download the sheet.</p>}
      <form method="get" className="mb-4 flex flex-wrap items-end gap-2">
        <div className="w-full sm:w-60">
          <Select aria-label="Section" name="section" defaultValue={section}>
            <option value="">All sections</option>
            <option value="none">No section</option>
            {sections.map((s) => (
              <option key={s.id} value={s.id}>
                {isAdmin ? `${codeOf.get(s.program_id) ?? "?"} · ${s.name}` : s.name}
              </option>
            ))}
          </Select>
        </div>
        <Button variant="secondary">Filter</Button>
      </form>
      {rows.length === 0 ? (
        <Empty>{section ? "No students in this section." : "No students this term."}</Empty>
      ) : (
        <form action={saveGradeSheet}>
          <Table label="Grade sheet" head={["Student", "Adviser evaluation", "Supervisor evaluation", "Documents", "Presentation", "Final grade"]}>
            {rows.map((r) => {
              const missing = r.missingDocs.length;
              const locked = missing > 0;
              const result = results.get(r.id);
              const shown = result ? RESULT[result] : undefined;
              return (
                <tr key={r.id}>
                  <Td>
                    <Link href={`/coordinator/students/${r.id}`} className="font-medium text-ink hover:text-navy hover:underline">
                      {r.student.full_name}
                    </Link>
                    <p className="text-[11px] text-muted-light">
                      {r.student.student_no ?? "No student no."}
                      {me.role === "admin" && r.program?.code ? ` · ${r.program.code}` : ""}
                      {r.section ? ` · ${r.section.name}` : ""}
                    </p>
                  </Td>
                  <Td>{r.integrity_failed.includes("adviser_eval") ? <span className="font-semibold text-brand">{INTEGRITY_TEXT}</span> : (r.adviser_eval ?? <span className="text-muted-light">Not yet</span>)}</Td>
                  <Td>{r.supervisorEvalFailed ? <span className="font-semibold text-brand">{INTEGRITY_TEXT}</span> : r.supervisorEval !== null ? `Submitted (${r.supervisorEval.toFixed(2)})` : <span className="text-muted-light">Not yet</span>}</Td>
                  <Td>
                    {r.docsApproved} of {r.docsRequired} approved
                  </Td>
                  <Td>{r.integrity_failed.includes("presentation") ? <span className="font-semibold text-brand">{INTEGRITY_TEXT}</span> : (r.presentation_score ?? <span className="text-muted-light">—</span>)}</Td>
                  <Td>
                    {r.integrity_failed.includes("grade") ? (
                      <span className="font-semibold text-brand">{INTEGRITY_TEXT}</span>
                    ) : canEncode ? (
                      <>
                        <input type="hidden" name="placement_id" value={r.id} />
                        <Input
                          name={`grade:${r.id}`}
                          aria-label={`Final grade for ${r.student.full_name}`}
                          defaultValue={r.final_grade ?? ""}
                          data-initial={r.final_grade ?? ""}
                          maxLength={MAX_GRADE}
                          disabled={locked && !r.final_grade}
                          className="sm:max-w-[8rem]"
                        />
                      </>
                    ) : (
                      (r.final_grade ?? <span className="text-muted-light">—</span>)
                    )}
                    {locked && (
                      <p className="mt-1 text-[11px]">
                        <Link href={`/coordinator/students/${r.id}`} className="font-semibold text-warn hover:underline">
                          Locked: {missing} document{missing === 1 ? "" : "s"} missing
                        </Link>
                        {r.final_grade && canEncode ? <span className="text-muted-light"> · clearing only</span> : null}
                      </p>
                    )}
                    {shown && (
                      <p className={`mt-1 text-[11px] font-semibold ${shown.tone}`} role="status">
                        {shown.text}
                      </p>
                    )}
                  </Td>
                </tr>
              );
            })}
          </Table>
          {canEncode && (
            <div className="mt-4 flex justify-end">
              <GradeSheetSave />
            </div>
          )}
        </form>
      )}
    </Card>
    </>
  );
}
