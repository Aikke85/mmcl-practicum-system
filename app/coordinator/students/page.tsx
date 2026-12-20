import { INTEGRITY_TEXT } from "@/lib/integrity-text";
import Link from "next/link";
import { Download } from "lucide-react";
import { BUTTON, BUTTON_BASE } from "@/components/ui/button-styles";
import { Card } from "@/components/ui/Card";
import { Button, Empty, Flash, Input, Select, Table, Td } from "@/components/ui/Form";
import { Pagination } from "@/components/ui/Pagination";
import { StatusPill } from "@/components/practicum/Tracker";
import { assignSection, markSelectedQualified, undoSelectedQualified } from "@/app/coordinator/actions";
import { coordinatorMonitoring, filterStudentRows } from "@/lib/coordinator";
import { listPrograms, listSections } from "@/lib/db";
import { STATUSES, STATUS_LABEL } from "@/lib/constants";
import { listHref, paginate } from "@/lib/paging";
import { hoursPercent } from "@/lib/practicum";
import { formatDate } from "@/lib/time";
import type { PageProps } from "@/lib/flash";

export const dynamic = "force-dynamic";

// The coordinator's monitoring sheet: company, supervisor, dates, adviser visits, hours and
// documents per student, which both coordinators we interviewed kept in Excel. The download
// gives the same rows as a CSV that opens in Excel.
export default async function CoordinatorStudentsPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const { me, term, rows } = await coordinatorMonitoring();
  const isAdmin = me.role === "admin";
  const q = searchParams?.q ?? "";
  const status = searchParams?.status ?? "";
  const company = searchParams?.company === "with" || searchParams?.company === "without" ? searchParams.company : "";
  // A coordinator has one program, so only admins get the program picker.
  const program = isAdmin ? (searchParams?.program ?? "") : "";
  const programs = Array.from(new Set(rows.map((r) => r.program?.code).filter(Boolean))).sort() as string[];
  const section = searchParams?.section ?? "";
  const qualified = searchParams?.qualified === "yes" || searchParams?.qualified === "no" ? searchParams.qualified : "";
  // Sections of the current term in scope (DUR-2); an admin sees "program · name".
  const [sections, allPrograms] = term?.is_current ? await Promise.all([listSections({ termId: term.id, programIds: isAdmin ? null : [me.program_id ?? ""] }), listPrograms()]) : [[], []];
  const codeOf = new Map(allPrograms.map((p) => [p.id, p.code]));
  const sectionLabel = (s: { name: string; program_id: string }) => (isAdmin ? `${codeOf.get(s.program_id) ?? "?"} · ${s.name}` : s.name);
  const filtered = filterStudentRows(rows, { q, status, program, company, section, qualified });

  const filters = { q, status, company, program, section, qualified };
  // The title, the download and the filters cover every match; the table shows one page of them.
  const query = new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString();
  const paged = paginate(filtered, searchParams?.page);
  const download = (
    <a href={`/api/export/students${query ? `?${query}` : ""}`} className={`${BUTTON_BASE} ${BUTTON.secondary} whitespace-nowrap`} download>
      <Download className="h-4 w-4" aria-hidden="true" />
      Download as Excel (CSV)
    </a>
  );

  return (
    <Card title={`Students (${filtered.length})`} action={download}>
      <Flash searchParams={searchParams} />
      <form method="get" className={`mb-4 grid gap-2 ${isAdmin ? "sm:grid-cols-2 lg:grid-cols-[1fr_160px_160px_140px_140px_120px_auto]" : "sm:grid-cols-2 lg:grid-cols-[1fr_160px_160px_140px_140px_auto]"}`}>
        <Input aria-label="Search students" name="q" placeholder="Search name, number, company, email" defaultValue={q} />
        <Select aria-label="Status" name="status" defaultValue={status}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </Select>
        <Select aria-label="Company" name="company" defaultValue={company}>
          <option value="">With or without a company</option>
          <option value="with">With a company</option>
          <option value="without">Without a company</option>
        </Select>
        <Select aria-label="Section" name="section" defaultValue={section}>
          <option value="">All sections</option>
          <option value="none">No section</option>
          {sections.map((s) => (
            <option key={s.id} value={s.id}>
              {sectionLabel(s)}
            </option>
          ))}
        </Select>
        <Select aria-label="Qualified" name="qualified" defaultValue={qualified}>
          <option value="">Qualified or not yet</option>
          <option value="yes">Qualified</option>
          <option value="no">Not yet qualified</option>
        </Select>
        {isAdmin && (
          <Select aria-label="Program" name="program" defaultValue={program}>
            <option value="">All programs</option>
            {programs.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </Select>
        )}
        <Button variant="secondary">Filter</Button>
      </form>
      {filtered.length > 0 && (
        // One form for the ticked students: the section move (when the term has sections) and the
        // qualified mark (PRE-1). The qualified buttons skip the section picker's "required" check.
        <form id="assign-section" action={assignSection} className="mb-4 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-white px-3 py-2 text-sm">
          <input type="hidden" name="back" value={listHref("/coordinator/students", { ...filters, page: paged.page })} />
          <span className="text-muted">{paged.pages > 1 ? "Tick students on this page, then" : "Tick students below, then"}</span>
          {sections.length > 0 && (
            <>
              <div className="w-full sm:w-56">
                <Select aria-label="Section for the ticked students" name="section_id" defaultValue="" required>
                  <option value="" disabled>
                    Choose a section
                  </option>
                  <option value="none">Remove from their section</option>
                  {sections.map((s) => (
                    <option key={s.id} value={s.id}>
                      {sectionLabel(s)}
                    </option>
                  ))}
                </Select>
              </div>
              <Button variant="secondary" pendingText="Moving…">
                Move selected
              </Button>
              <span className="hidden text-muted-light sm:inline" aria-hidden="true">
                |
              </span>
            </>
          )}
          <Button variant="secondary" formAction={markSelectedQualified} formNoValidate>
            Mark qualified
          </Button>
          <Button variant="secondary" formAction={undoSelectedQualified} formNoValidate confirm="Remove the qualified mark from the ticked students?">
            Undo qualified
          </Button>
        </form>
      )}
      {filtered.length === 0 ? (
        <Empty>No students match.</Empty>
      ) : (
        <Table label="Students" head={["", "Student", "Status", "Company", "Dates", "Adviser", "Hours", "Documents", "Grade", ""]}>
          {paged.rows.map((r) => {
            const pct = hoursPercent(r.hours, r.required_hours);
            const missing = r.missingDocs.length;
            return (
              <tr key={r.id}>
                <Td>
                  <input type="checkbox" name="placement_id" value={r.id} form="assign-section" aria-label={`Select ${r.student.full_name}`} className="h-4 w-4" />
                </Td>
                <Td>
                  <Link href={`/coordinator/students/${r.id}`} className="font-medium text-ink hover:text-navy hover:underline">
                    {r.student.full_name}
                  </Link>
                  <p className="text-[11px] text-muted-light">
                    {r.student.student_no ?? "No student no."}
                    {isAdmin && r.program?.code ? ` · ${r.program.code}` : ""}
                    {r.section ? ` · ${r.section.name}` : ""}
                  </p>
                  {r.qualified_at && <p className="text-[11px] font-semibold text-success">Qualified {formatDate(r.qualified_at)}</p>}
                </Td>
                <Td>
                  <StatusPill status={r.status} />
                </Td>
                <Td>
                  {r.company?.name ?? <span className="text-muted-light">None</span>}
                  <p className="text-[11px] text-muted-light">{r.supervisor?.full_name ?? "No supervisor yet"}</p>
                </Td>
                <Td className="whitespace-nowrap">
                  {r.start_date || r.end_date ? (
                    <>
                      {formatDate(r.start_date)}
                      <span className="text-muted-light"> to </span>
                      {formatDate(r.end_date)}
                    </>
                  ) : (
                    <span className="text-muted-light">Not set</span>
                  )}
                </Td>
                <Td>
                  {r.adviser?.full_name ?? <span className="text-muted-light">Unassigned</span>}
                  <p className="text-[11px] text-muted-light">{r.lastVisit ? `Last visit ${formatDate(r.lastVisit)}` : "No visit yet"}</p>
                </Td>
                <Td className="whitespace-nowrap">
                  {r.hours.toFixed(1)} of {r.required_hours ?? "—"}
                  {pct !== null && <span className="text-muted-light"> ({pct}%)</span>}
                </Td>
                <Td>
                  {r.docsApproved} of {r.docsRequired} approved
                  {missing > 0 && <p className="text-[11px] font-semibold text-warn">{missing} missing</p>}
                </Td>
                <Td>{r.integrity_failed.includes("grade") || (!r.final_grade && r.integrity_failed.includes("adviser_eval")) ? <span className="font-semibold text-brand">{INTEGRITY_TEXT}</span> : (r.final_grade ?? r.adviser_eval ?? "—")}</Td>
                <Td>
                  <Link href={`/coordinator/students/${r.id}`} className={`${BUTTON_BASE} ${BUTTON.secondary} whitespace-nowrap`} aria-label={`Open ${r.student.full_name}`}>
                    Open
                  </Link>
                </Td>
              </tr>
            );
          })}
        </Table>
      )}
      <Pagination paged={paged} path="/coordinator/students" params={filters} label="Student pages" noun={paged.total === 1 ? "student" : "students"} />
    </Card>
  );
}
