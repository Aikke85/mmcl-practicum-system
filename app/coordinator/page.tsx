import Link from "next/link";
import { Card, StatCard } from "@/components/ui/Card";
import { Bar } from "@/components/ui/Bar";
import { Empty, Flash, Table, Td } from "@/components/ui/Form";
import { Notifications } from "@/components/practicum/Notifications";
import { StatusPill } from "@/components/practicum/Tracker";
import { db } from "@/lib/db";
import { coordinatorRows } from "@/lib/coordinator";
import { OJT_TYPE_LABEL, STATUSES, STATUS_LABEL } from "@/lib/constants";
import { companyStats } from "@/lib/reports";
import type { PageProps } from "@/lib/flash";

export const dynamic = "force-dynamic";

export default async function CoordinatorDashboard(props: PageProps) {
  const searchParams = await props.searchParams;
  // Company ratings don't depend on the student list, so they load at the same time.
  const statsPromise = companyStats();
  statsPromise.catch(() => {}); // awaited below; avoids an unhandled rejection if the page exits early
  const { me, term, rows } = await coordinatorRows();
  if (!term) {
    return (
      <Empty>
        No practicum term exists yet.{" "}
        <Link href="/coordinator/settings" className="font-semibold text-brand">
          Create one in Settings
        </Link>
        .
      </Empty>
    );
  }

  const ids = rows.map((r) => r.id);
  const [{ data: subs }, { count: endorsementRequests }] = await Promise.all([
    ids.length ? db().from("student_stage_submission").select("placement_id, stage_id, version, status").in("placement_id", ids) : Promise.resolve({ data: [] }),
    ids.length
      ? db().from("student_hte_preference").select("preference_id", { count: "exact", head: true }).in("placement_id", ids).eq("status", "requested")
      : Promise.resolve({ count: 0 }),
  ]);
  const latest = new Map<string, { version: number; status: string }>();
  for (const s of subs ?? []) {
    const key = `${s.placement_id}:${s.stage_id}`;
    if (!latest.has(key) || latest.get(key)!.version < (s.version as number)) latest.set(key, { version: s.version as number, status: s.status as string });
  }
  const toReview = Array.from(latest.values()).filter((s) => s.status === "pending").length;

  const placed = rows.filter((r) => r.company);
  const unplaced = rows.filter((r) => !r.company && r.status !== "withdrawn");
  const unfinished = placed.filter((r) => r.required_hours && r.hours < r.required_hours && r.status !== "completed" && r.status !== "withdrawn");
  const byStatus = STATUSES.map((s) => ({ s, n: rows.filter((r) => r.status === s).length }));
  const byType = ["on-site", "remote", "hybrid"].map((t) => ({ t, n: placed.filter((r) => r.ojt_type === t).length }));
  const stats = (await statsPromise).filter((c) => c.hostCount > 0).sort((a, b) => (b.hostAverage ?? 0) - (a.hostAverage ?? 0));

  return (
    <>
      <Flash searchParams={searchParams} />
      <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">
        <StatCard label="Students this term" value={String(rows.length)} hint={term.name} />
        <StatCard label="With a company" value={String(placed.length)} hint={`${unplaced.length} still without a company`} />
        <StatCard label="Documents to review" value={String(toReview)} hint={`${endorsementRequests ?? 0} endorsement requests`} />
        <StatCard label="Completed" value={String(rows.filter((r) => r.status === "completed").length)} hint={`${unfinished.length} placed but short on hours`} />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card title="Status overview" className="lg:col-span-2">
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-3">
              {byStatus.map(({ s, n }) => (
                <div key={s}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-ink">{STATUS_LABEL[s]}</span>
                    <span className="text-muted-light">{n}</span>
                  </div>
                  <Bar value={rows.length ? (n / rows.length) * 100 : 0} tone="navy" />
                </div>
              ))}
            </div>
            <div className="space-y-3">
              <p className="text-xs font-medium text-muted">Type of OJT (placed students)</p>
              {byType.map(({ t, n }) => (
                <div key={t}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-ink">{OJT_TYPE_LABEL[t]}</span>
                    <span className="text-muted-light">{n}</span>
                  </div>
                  <Bar value={placed.length ? (n / placed.length) * 100 : 0} tone="amber" />
                </div>
              ))}
              <p className="text-[11px] text-muted-light">{placed.filter((r) => !r.ojt_type).length} placed students have no OJT type recorded.</p>
            </div>
          </div>
        </Card>
        <Notifications userId={me.id} back="/coordinator" />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Students without a company">
          {unplaced.length === 0 ? (
            <Empty>Every student has a company.</Empty>
          ) : (
            <ul className="divide-y divide-border text-sm">
              {unplaced.map((r) => (
                <li key={r.id} className="flex items-center justify-between py-2">
                  <Link href={`/coordinator/students/${r.id}`} className="font-medium text-ink hover:text-brand">
                    {r.student.full_name}
                  </Link>
                  <span className="flex items-center gap-2 text-xs text-muted">
                    {r.program?.code} <StatusPill status={r.status} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Placed students not yet done with their hours">
          {unfinished.length === 0 ? (
            <Empty>Nobody is short on hours, or required hours are not set.</Empty>
          ) : (
            <Table head={["Student", "Company", "Hours left"]}>
              {unfinished.map((r) => (
                <tr key={r.id}>
                  <Td>
                    <Link href={`/coordinator/students/${r.id}`} className="font-medium text-ink hover:text-brand">
                      {r.student.full_name}
                    </Link>
                  </Td>
                  <Td>{r.company?.name}</Td>
                  <Td>
                    {(r.required_hours! - r.hours).toFixed(1)} of {r.required_hours}
                  </Td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
      </div>

      <Card title="Host ratings by company">
        {stats.length === 0 ? (
          <Empty>No host evaluations yet.</Empty>
        ) : (
          <Table head={["Company", "Average host rating", "Evaluations", "Supervisor rating of students", "Adviser endorsement"]}>
            {stats.map((s) => (
              <tr key={s.company.id}>
                <Td className="font-medium text-ink">{s.company.name}</Td>
                <Td>{s.hostAverage?.toFixed(2)} / 5</Td>
                <Td>{s.hostCount}</Td>
                <Td>{s.performanceAverage === null ? "—" : s.performanceAverage.toFixed(2)}</Td>
                <Td>
                  {s.endorseYes + s.endorseNo === 0 ? "No visit verdicts yet" : `${s.endorseYes} yes · ${s.endorseNo} no`}
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  );
}
