import { Card } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { Button, Empty, Field, Flash, Input, Table, Td, Textarea } from "@/components/ui/Form";
import { HoursProgress } from "@/components/practicum/Tracker";
import { getStudentBundle } from "@/lib/student";
import { formatDate, formatDateTime, type PageProps } from "@/lib/flash";
import { addTimeRecord, submitJournal } from "@/app/student/actions";
import { ATTENDANCE_LABEL, JOURNAL_STATUS } from "@/lib/constants";
import { ReviewPill } from "@/components/practicum/Attendance";

export const dynamic = "force-dynamic";


function mondayOf(date: Date) {
  const d = new Date(date);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

export default async function StudentReportsPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const { bundle } = await getStudentBundle();
  if (!bundle) return <Empty>No practicum term is open yet.</Empty>;
  const placed = Boolean(bundle.company);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      <Flash searchParams={searchParams} />
      <Card title="Hours">
        <HoursProgress hours={bundle.hours} required={bundle.placement.required_hours} verified={bundle.verifiedHours} />
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Daily time record">
          <p className="mb-4 text-xs text-muted-light">Log each working day. Your HTE supervisor approves or rejects each entry. Saving a day again updates it and sends it back for review, until it is approved.</p>
          <form action={addTimeRecord} className="grid gap-3 sm:grid-cols-4">
            <Field label="Date">
              <Input type="date" name="date" required defaultValue={today} />
            </Field>
            <Field label="Time in">
              <Input type="time" name="time_in" />
            </Field>
            <Field label="Time out">
              <Input type="time" name="time_out" />
            </Field>
            <Field label="Or hours">
              <Input type="number" name="hours" min={0.5} max={24} step={0.5} />
            </Field>
            <div>
              <Button disabled={!placed}>Save day</Button>
            </div>
          </form>
          {!placed && <p className="mt-2 text-[11px] text-muted-light">Available once you are placed with a company.</p>}
        </Card>

        <Card title="Weekly journal">
          <p className="mb-4 text-xs text-muted-light">Submit your daily journal once a week. Your adviser reviews it.</p>
          <form action={submitJournal} className="space-y-3">
            <Field label="Week starting (Monday)">
              <Input type="date" name="week_date" required defaultValue={mondayOf(new Date())} />
            </Field>
            <Field label="Journal">
              <Textarea name="content" rows={5} required minLength={20} maxLength={8000} placeholder="Mon: ... Tue: ..." />
            </Field>
            <Button disabled={!placed}>Submit journal</Button>
          </form>
        </Card>
      </div>

      <Card title="My time records">
        {bundle.timeRecords.length === 0 ? (
          <Empty>No time records yet.</Empty>
        ) : (
          <Table head={["Date", "Time in", "Time out", "Hours", "Supervisor", "Reason"]}>
            {bundle.timeRecords.map((r) => (
              <tr key={r.id}>
                <Td>{formatDate(r.date)}</Td>
                <Td>{r.time_in?.slice(0, 5) ?? "—"}</Td>
                <Td>{r.time_out?.slice(0, 5) ?? "—"}</Td>
                <Td>{r.hours.toFixed(2)}</Td>
                <Td>
                  <div className="flex flex-wrap gap-1">
                    <ReviewPill status={r.status} />
                    {r.attendance && r.attendance !== "present" && (
                      <Pill tone={r.attendance === "absent" ? "red" : "amber"}>{ATTENDANCE_LABEL[r.attendance]}</Pill>
                    )}
                  </div>
                </Td>
                <Td className="text-xs text-muted">{r.review_reason ?? "—"}</Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Card title="My journals">
        {bundle.journals.length === 0 ? (
          <Empty>No journals yet.</Empty>
        ) : (
          <ul className="space-y-3">
            {bundle.journals.map((j) => {
              const [label, tone] = JOURNAL_STATUS[j.status] ?? JOURNAL_STATUS.submitted;
              return (
                <li key={j.id} className="rounded-xl border border-border p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-ink">Week of {formatDate(j.week_date)}</p>
                    <div className="flex gap-2">
                      {j.rep_status !== "pending" && <Pill tone={j.rep_status === "approved" ? "blue" : "red"}>{j.rep_status === "approved" ? "Approved by HTE" : "Rejected by HTE"}</Pill>}
                      <Pill tone={tone}>{label}</Pill>
                    </div>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-xs text-muted">{j.content}</p>
                  {j.rep_reason && <p className="mt-2 text-xs text-ink">Supervisor: {j.rep_reason}</p>}
                  {j.adviser_remarks && (
                    <p className="mt-2 text-xs text-ink">
                      Adviser ({formatDateTime(j.reviewed_at)}): {j.adviser_remarks}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </>
  );
}
