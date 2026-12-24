import Link from "next/link";
import { BUTTON, BUTTON_BASE } from "@/components/ui/button-styles";
import { Card, StatCard } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { Empty, Flash, Table, Td } from "@/components/ui/Form";
import { StatusPill } from "@/components/practicum/Tracker";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { getCurrentTerm, hoursPercent } from "@/lib/practicum";
import { listPlacements } from "@/lib/lists";
import { adviserCanReview } from "@/lib/journal-review";
import type { PageProps } from "@/lib/flash";

export const dynamic = "force-dynamic";

export default async function FacultyHome(props: PageProps) {
  const searchParams = await props.searchParams;
  const me = await requireRole("faculty");
  const term = await getCurrentTerm();
  const rows = term && me.adviser_id ? await listPlacements(term.id, { adviserId: me.adviser_id }) : [];
  const ids = rows.map((r) => r.id);
  const [{ data: pending }, { data: visits }] = ids.length
    ? await Promise.all([
        db().from("daily_journal").select("placement_id, status, rep_status").in("placement_id", ids).eq("status", "submitted"),
        db().from("progress_report").select("placement_id").in("placement_id", ids),
      ])
    : [{ data: [] }, { data: [] }];
  // Only weeks the adviser can act on now (supervisor first), as on the student page (finding A2).
  const hasSupervisor = new Map(rows.map((r) => [r.id, Boolean(r.supervisor_id)]));
  const pendingBy = new Map<string, number>();
  for (const r of pending ?? []) {
    const id = r.placement_id as string;
    if (!adviserCanReview(r as { status: string; rep_status: string }, hasSupervisor.get(id) ?? false)) continue;
    pendingBy.set(id, (pendingBy.get(id) ?? 0) + 1);
  }
  const visited = new Set((visits ?? []).map((v) => v.placement_id as string));
  const active = rows.filter((r) => r.status !== "withdrawn");
  const filter = searchParams.filter === "review" || searchParams.filter === "unevaluated" ? searchParams.filter : null;
  const shown =
    filter === "review"
      ? rows.filter((r) => (pendingBy.get(r.id) ?? 0) > 0)
      : filter === "unevaluated"
        ? active.filter((r) => !r.adviser_eval)
        : rows;
  const filterLabel = filter === "review" ? "Needs journal review" : filter === "unevaluated" ? "Needs P/F/C evaluation" : null;

  return (
    <>
      <Flash searchParams={searchParams} />
      <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">
        <StatCard label="Advisees" value={String(rows.length)} hint={term?.name} href="/faculty" />
        <StatCard label="Journals to review" value={String(Array.from(pendingBy.values()).reduce((a, b) => a + b, 0))} href="/faculty?filter=review" />
        <StatCard label="Visited" value={`${visited.size}/${active.length}`} href="/faculty/visits" />
        <StatCard label="Evaluated (P/F/C)" value={`${active.filter((r) => r.adviser_eval).length}/${active.length}`} href="/faculty?filter=unevaluated" />
      </div>

      {/* Notices are under the header bell, as on the student Home (AD3, 2026-12-14), so the table has the full width. */}
      <Card
        title="My students"
        action={
          filterLabel ? (
            <Link href="/faculty" className="text-xs font-medium text-action hover:underline whitespace-nowrap">
              {filterLabel} · Show all
            </Link>
          ) : undefined
        }
      >
          {shown.length === 0 ? (
            <Empty>{filter ? "No students match this filter." : "No students are assigned to you this term."}</Empty>
          ) : (
            <Table head={["Student", "Section", "Company", "Status", "Hours", "To review", ""]}>
              {shown.map((r) => {
                const pct = hoursPercent(r.hours, r.required_hours);
                return (
                  <tr key={r.id}>
                    <Td>
                      <p className="font-medium text-ink">{r.student.full_name}</p>
                      <p className="text-[11px] text-muted-light">{r.program?.code}</p>
                    </Td>
                    {/* This term's section (DUR-21). */}
                    <Td className="whitespace-nowrap">{r.section?.name ?? "—"}</Td>
                    <Td>{r.company?.name ?? <span className="text-muted-light">Not placed</span>}</Td>
                    <Td>
                      <StatusPill status={r.status} />
                    </Td>
                    <Td>
                      {r.hours.toFixed(1)}
                      {pct !== null && <span className="text-muted-light"> ({pct}%)</span>}
                    </Td>
                    <Td>{pendingBy.get(r.id) ? <Pill tone="amber">{pendingBy.get(r.id)}</Pill> : "—"}</Td>
                    <Td>
                      <Link href={`/faculty/students/${r.id}`} className={`${BUTTON_BASE} ${BUTTON.secondary} whitespace-nowrap`} aria-label={`Open ${r.student.full_name}`}>
                        Open
                      </Link>
                    </Td>
                  </tr>
                );
              })}
            </Table>
          )}
      </Card>
    </>
  );
}
