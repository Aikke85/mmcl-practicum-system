import { Pill } from "@/components/ui/Pill";
import { StatusText } from "@/components/practicum/StudentUi";
import { ATTENDANCE_LABEL, REVIEW_STATUS } from "@/lib/constants";
import { formatDate } from "@/lib/flash";
import type { ReviewStatus, TimeRecord } from "@/lib/types";

export function attendanceCounts(records: TimeRecord[]) {
  return {
    late: records.filter((r) => r.attendance === "late").length,
    absent: records.filter((r) => r.attendance === "absent").length,
    pending: records.filter((r) => r.status === "pending").length,
    rejected: records.filter((r) => r.status === "rejected").length,
  };
}

export function ReviewPill({ status }: { status: ReviewStatus }) {
  const [label, tone] = REVIEW_STATUS[status] ?? REVIEW_STATUS.pending;
  return <Pill tone={tone}>{label}</Pill>;
}

/** The same status as coloured text, for long lists where most rows are settled (rubric P3). */
export function ReviewWord({ status }: { status: ReviewStatus }) {
  const [label, tone] = REVIEW_STATUS[status] ?? REVIEW_STATUS.pending;
  return <StatusText tone={status === "approved" ? "green" : tone}>{label}</StatusText>;
}

/** Late and absent history as marked by the company supervisor. */
export function AttendanceSummary({ records }: { records: TimeRecord[] }) {
  const c = attendanceCounts(records);
  const flagged = records.filter((r) => r.attendance === "late" || r.attendance === "absent");
  const stats: [string, number][] = [
    ["Days logged", records.filter((r) => r.attendance !== "absent").length],
    ["Late", c.late],
    ["Absent", c.absent],
    ["Waiting for review", c.pending],
  ];
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-lg bg-surface px-3 py-2">
            <p className="text-[11px] text-muted">{label}</p>
            <p className="text-lg font-semibold text-ink">{value}</p>
          </div>
        ))}
      </div>
      {flagged.length > 0 && (
        <ul className="mt-3 divide-y divide-border text-xs">
          {flagged.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 py-1.5">
              <span>
                {formatDate(r.date)}
                {r.attendance_note ? <span className="text-muted"> · {r.attendance_note}</span> : null}
              </span>
              <Pill tone={r.attendance === "absent" ? "red" : "amber"}>{ATTENDANCE_LABEL[r.attendance as "late" | "absent"]}</Pill>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
