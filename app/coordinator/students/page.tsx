import Link from "next/link";
import { Download } from "lucide-react";
import { BUTTON, BUTTON_BASE } from "@/components/ui/button-styles";
import { Card } from "@/components/ui/Card";
import { Button, Empty, Input, Select, Table, Td } from "@/components/ui/Form";
import { StatusPill } from "@/components/practicum/Tracker";
import { coordinatorMonitoring, filterStudentRows } from "@/lib/coordinator";
import { STATUSES, STATUS_LABEL } from "@/lib/constants";
import { hoursPercent } from "@/lib/practicum";
import { formatDate } from "@/lib/time";
import type { PageProps } from "@/lib/flash";

export const dynamic = "force-dynamic";

// The coordinator's monitoring sheet: company, supervisor, dates, adviser visits, hours and
// documents per student, which both coordinators we interviewed kept in Excel. The download
// gives the same rows as a CSV that opens in Excel.
export default async function CoordinatorStudentsPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const { me, rows } = await coordinatorMonitoring();
  const isAdmin = me.role === "admin";
  const q = searchParams?.q ?? "";
  const status = searchParams?.status ?? "";
  const company = searchParams?.company === "with" || searchParams?.company === "without" ? searchParams.company : "";
  // A coordinator has one program, so only admins get the program picker.
  const program = isAdmin ? (searchParams?.program ?? "") : "";
  const programs = Array.from(new Set(rows.map((r) => r.program?.code).filter(Boolean))).sort() as string[];
  const filtered = filterStudentRows(rows, { q, status, program, company });

  const query = new URLSearchParams(Object.entries({ q, status, company, program }).filter(([, v]) => v)).toString();
  const download = (
    <a href={`/api/export/students${query ? `?${query}` : ""}`} className={`${BUTTON_BASE} ${BUTTON.secondary} whitespace-nowrap`} download>
      <Download className="h-4 w-4" aria-hidden="true" />
      Download as Excel (CSV)
    </a>
  );

  return (
    <Card title={`Students (${filtered.length})`} action={download}>
      <form method="get" className={`mb-4 grid gap-2 ${isAdmin ? "sm:grid-cols-[1fr_180px_180px_140px_auto]" : "sm:grid-cols-[1fr_180px_180px_auto]"}`}>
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
      {filtered.length === 0 ? (
        <Empty>No students match.</Empty>
      ) : (
        <Table label="Students" head={["Student", "Status", "Company", "Dates", "Adviser", "Hours", "Documents", "Grade", ""]}>
          {filtered.map((r) => {
            const pct = hoursPercent(r.hours, r.required_hours);
            const missing = r.missingDocs.length;
            return (
              <tr key={r.id}>
                <Td>
                  <Link href={`/coordinator/students/${r.id}`} className="font-medium text-ink hover:text-navy hover:underline">
                    {r.student.full_name}
                  </Link>
                  <p className="text-[11px] text-muted-light">
                    {r.student.student_no ?? "No student no."}
                    {isAdmin && r.program?.code ? ` · ${r.program.code}` : ""}
                  </p>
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
                <Td>{r.final_grade ?? r.adviser_eval ?? "—"}</Td>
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
    </Card>
  );
}
