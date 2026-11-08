import Link from "next/link";
import { BUTTON, BUTTON_BASE } from "@/components/ui/button-styles";
import { Card } from "@/components/ui/Card";
import { Button, Empty, Input, Select, Table, Td } from "@/components/ui/Form";
import { StatusPill } from "@/components/practicum/Tracker";
import { coordinatorRows } from "@/lib/coordinator";
import { STATUSES, STATUS_LABEL } from "@/lib/constants";
import { hoursPercent } from "@/lib/practicum";
import type { PageProps } from "@/lib/flash";

export const dynamic = "force-dynamic";

export default async function CoordinatorStudentsPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const { rows } = await coordinatorRows();
  const q = (searchParams?.q ?? "").toLowerCase();
  const status = searchParams?.status ?? "";
  const program = searchParams?.program ?? "";
  const programs = Array.from(new Set(rows.map((r) => r.program?.code).filter(Boolean))) as string[];
  const filtered = rows.filter(
    (r) =>
      (!q || [r.student.full_name, r.student.student_no, r.company?.name, r.student.email].some((v) => v?.toLowerCase().includes(q))) &&
      (!status || r.status === status) &&
      (!program || r.program?.code === program),
  );

  return (
    <Card title={`Students (${filtered.length})`}>
      <form method="get" className="mb-4 grid gap-2 sm:grid-cols-[1fr_180px_140px_auto]">
        <Input aria-label="Search students" name="q" placeholder="Search name, number, company, email" defaultValue={searchParams?.q ?? ""} />
        <Select aria-label="Status" name="status" defaultValue={status}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </Select>
        <Select aria-label="Program" name="program" defaultValue={program}>
          <option value="">All programs</option>
          {programs.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </Select>
        <Button variant="secondary">Filter</Button>
      </form>
      {filtered.length === 0 ? (
        <Empty>No students match.</Empty>
      ) : (
        <Table head={["Student", "Program", "Status", "Company", "Adviser", "Hours", "Grade", ""]}>
          {filtered.map((r) => {
            const pct = hoursPercent(r.hours, r.required_hours);
            return (
              <tr key={r.id}>
                <Td>
                  <p className="font-medium text-ink">{r.student.full_name}</p>
                  <p className="text-[11px] text-muted-light">{r.student.student_no}</p>
                </Td>
                <Td>{r.program?.code ?? "—"}</Td>
                <Td>
                  <StatusPill status={r.status} />
                </Td>
                <Td>{r.company?.name ?? <span className="text-muted-light">None</span>}</Td>
                <Td>{r.adviser?.full_name ?? <span className="text-muted-light">Unassigned</span>}</Td>
                <Td>
                  {r.hours.toFixed(1)}
                  {pct !== null && <span className="text-muted-light"> ({pct}%)</span>}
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
