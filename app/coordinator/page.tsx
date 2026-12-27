import Link from "next/link";
import { Card, StatCard } from "@/components/ui/Card";
import { Bar } from "@/components/ui/Bar";
import { Empty, Flash, Table, Td } from "@/components/ui/Form";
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
        {me.role === "admin" ? (
          <>
            <Link href="/coordinator/settings" className="font-semibold text-action">
              Create one in Settings
            </Link>
            .
          </>
        ) : (
          "The administrator sets one in Settings."
        )}
      </Empty>
    );
  }

  const ids = rows.map((r) => r.id);
  const [{ data: subs, error: subsError }, { count: endorsementRequests }] = await Promise.all([
    ids.length ? db().from("student_stage_submission").select("placement_id, stage_id, version, status, file_url").in("placement_id", ids) : Promise.resolve({ data: [], error: null }),
    ids.length
      ? db().from("student_hte_preference").select("preference_id", { count: "exact", head: true }).in("placement_id", ids).eq("status", "requested")
      : Promise.resolve({ count: 0 }),
  ]);
  // A failed query would otherwise show "0 documents to review" (error.tsx shows the failure instead).
  if (subsError) throw new Error(`Dashboard submissions query failed: ${subsError.message}`);
  const latest = new Map<string, { version: number; status: string; file: boolean }>();
  for (const s of subs ?? []) {
    const key = `${s.placement_id}:${s.stage_id}`;
    if (!latest.has(key) || latest.get(key)!.version < (s.version as number))
      latest.set(key, { version: s.version as number, status: s.status as string, file: !!s.file_url });
  }
  // Same rule as the Requirements queue the card links to: the latest version, pending, with a file.
  const toReview = Array.from(latest.values()).filter((s) => s.status === "pending" && s.file).length;

  const placed = rows.filter((r) => r.company);
  const unplaced = rows.filter((r) => !r.company && r.status !== "withdrawn");
  const unfinished = placed.filter((r) => r.required_hours && r.hours < r.required_hours && r.status !== "completed" && r.status !== "withdrawn");
  const byStatus = STATUSES.map((s) => ({ s, n: rows.filter((r) => r.status === s).length }));
  const byType = ["on-site", "remote", "hybrid"].map((t) => ({ t, n: placed.filter((r) => r.ojt_type === t).length }));
  // Concern 4 (paper: how many are placed "and in which companies"): placed students per company, most first.
  const perCompany = Array.from(
    placed.reduce((m, r) => m.set(r.company!.id, { name: r.company!.name, n: (m.get(r.company!.id)?.n ?? 0) + 1 }), new Map<string, { name: string; n: number }>()),
  )
    .map(([id, c]) => ({ id, ...c }))
    .sort((a, b) => b.n - a.n || a.name.localeCompare(b.name));
  const studentsLink = (p: Record<string, string>) => `/coordinator/students?${new URLSearchParams(p).toString()}`;
  const stats = (await statsPromise).filter((c) => c.hostCount > 0).sort((a, b) => (b.hostAverage ?? 0) - (a.hostAverage ?? 0));

  return (
    <>
      <Flash searchParams={searchParams} />
      <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">
        <StatCard label="Students this term" value={String(rows.length)} hint={term.name} href="/coordinator/students" />
        <StatCard label="With a company" value={String(placed.length)} hint={`${unplaced.length} still without a company`} href={studentsLink({ company: "with" })} />
        <StatCard
          label="Documents to review"
          value={String(toReview)}
          href="/coordinator/requirements"
          subLink={{ label: `${endorsementRequests ?? 0} endorsement ${endorsementRequests === 1 ? "request" : "requests"}`, href: "/coordinator/endorsements" }}
        />
        <StatCard
          label="Completed"
          value={String(rows.filter((r) => r.status === "completed").length)}
          hint={`${unfinished.length} placed but short on hours`}
          href={studentsLink({ status: "completed" })}
        />
      </div>

      {/* Notices are under the header bell, as on the student, adviser and supervisor homes, so Status overview takes the full width. */}
      <Card title="Status overview">
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-3">
            {byStatus.map(({ s, n }) => (
              <div key={s}>
                <div className="mb-1 flex justify-between text-xs">
                  <Link href={studentsLink({ status: s })} className="text-ink hover:text-action">
                    {STATUS_LABEL[s]}
                  </Link>
                  <span className="text-muted-light">{n}</span>
                </div>
                <Bar value={rows.length ? (n / rows.length) * 100 : 0} tone="navy" />
              </div>
            ))}
          </div>
          <div className="space-y-3">
            <p className="text-xs font-medium text-muted">Placed per company</p>
            {perCompany.length === 0 ? (
              <p className="text-xs text-muted-light">No student has a company yet.</p>
            ) : (
              <ul className="divide-y divide-border text-sm">
                {perCompany.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-3 py-1.5">
                    <Link href={studentsLink({ company: "with", q: c.name })} className="min-w-0 truncate text-ink hover:text-action">
                      {c.name}
                    </Link>
                    <span className="shrink-0 text-xs tabular-nums text-muted-light">
                      {c.n} {c.n === 1 ? "student" : "students"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className="pt-2 text-xs font-medium text-muted">Type of OJT (placed students)</p>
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

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Students without a company">
          {unplaced.length === 0 ? (
            <Empty>Every student has a company.</Empty>
          ) : (
            <ul className="divide-y divide-border text-sm">
              {unplaced.map((r) => (
                <li key={r.id} className="flex items-center justify-between py-2">
                  <Link href={`/coordinator/students/${r.id}`} className="font-medium text-ink hover:text-action">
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
                    <Link href={`/coordinator/students/${r.id}`} className="font-medium text-ink hover:text-action">
                      {r.student.full_name}
                    </Link>
                  </Td>
                  <Td>{r.company?.name}</Td>
                  <Td>
                    {(r.required_hours! - r.hours).toFixed(1)} h left of {r.required_hours}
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
                  {/* "1 yes · 0 no" stays together on a phone (CF3, 2026-12-14). */}
                  {s.endorseYes + s.endorseNo === 0 ? "No visit verdicts yet" : <span className="inline-block whitespace-nowrap">{`${s.endorseYes} yes · ${s.endorseNo} no`}</span>}
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  );
}
