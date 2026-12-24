import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { Button, Empty, Field, Flash, Select, Table, Td } from "@/components/ui/Form";
import { PracticumMap } from "@/components/practicum/PracticumMap";
import { listCompanies, listPostings, listProfiles, queryPlacements } from "@/lib/db";
import { adviserColors, coordinatorPins, legend, mapAdvisers, plainPins, unlocatedCompanies } from "@/lib/map";
import { todayManila } from "@/lib/time";
import { coordinatorRows } from "@/lib/coordinator";
import type { PageProps } from "@/lib/flash";
import { assignAdviser } from "@/app/coordinator/actions";

export const dynamic = "force-dynamic";

export default async function FacultyAssignmentPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const { me, term, rows } = await coordinatorRows();
  // Loads count every program's active students this term (deactivated students are left out).
  const [allAdvisers, allPlacements, companies, postings] = await Promise.all([
    listProfiles({ role: "faculty" }),
    term ? queryPlacements({ termId: term.id }) : Promise.resolve([]),
    listCompanies(),
    listPostings({ openOnly: true }),
  ]);
  // Deactivated advisers are kept for the map only (their students keep a color, review I-5).
  const programAdvisers = allAdvisers.filter((a) => a.adviser_id && (me.role === "admin" || a.program_id === me.program_id));
  const advisers = programAdvisers.filter((a) => a.active);
  const load = new Map<string, number>();
  for (const p of allPlacements) if (p.adviser_id) load.set(p.adviser_id, (load.get(p.adviser_id) ?? 0) + 1);
  const unassigned = rows.filter((r) => !r.adviser_id && r.status !== "withdrawn");

  // Company map (MAP-5 to MAP-7): this term's students by company, colored by adviser.
  const mapAdviserList = mapAdvisers(rows, programAdvisers);
  const colors = adviserColors(mapAdviserList.map((a) => a.adviserId));
  const loadLabel = (a: (typeof advisers)[number]) => `${a.full_name} (${load.get(a.adviser_id!) ?? 0} of max ${a.max_load ?? "?"})`;
  const today = todayManila();
  // The plain map shows what a student of this program sees (admins: every program).
  const openPostings = postings.filter(
    (p) => (me.role === "admin" || p.program_id === null || p.program_id === me.program_id) && (!p.closes_on || p.closes_on >= today),
  );

  return (
    <>
      <Flash searchParams={searchParams} />
      <Card title="Where your students are">
        <PracticumMap
          views={[
            { key: "assignments", label: "Assignments", pins: coordinatorPins(rows, colors) },
            { key: "plain", label: "Plain map", pins: plainPins(companies, openPostings) },
          ]}
          legend={legend(rows, mapAdviserList, colors)}
          unlocated={unlocatedCompanies(rows)}
          assign={{ advisers: advisers.map((a) => ({ adviserId: a.adviser_id!, label: loadLabel(a), programId: a.program_id })) }}
          emptyText="None of your students has a company with a location yet."
        />
      </Card>

      <Card title={`Assign an adviser (${unassigned.length} students unassigned)`}>
        {unassigned.length === 0 ? (
          <Empty>Every student has an adviser.</Empty>
        ) : (
          <form action={assignAdviser} className="space-y-4">
            <Field label="Practicum adviser">
              <Select name="adviser_id" required defaultValue="">
                <option value="" disabled>
                  Choose an adviser
                </option>
                {advisers.map((a) => (
                  <option key={a.id} value={a.adviser_id!}>
                    {loadLabel(a)}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {unassigned.map((r) => (
                <label key={r.id} className="flex items-start gap-2 rounded-lg border border-border p-3 text-sm has-[:checked]:border-action has-[:checked]:bg-action-soft">
                  <input type="checkbox" name="placement_id" value={r.id} className="mt-1 accent-action" />
                  <span>
                    <span className="block font-medium text-ink">{r.student.full_name}</span>
                    <span className="block text-[11px] text-muted">
                      {r.program?.code} · {r.company ? `${r.company.name}, ${r.company.city ?? ""}` : "No company yet"}
                    </span>
                  </span>
                </label>
              ))}
            </div>
            <Button>Assign selected</Button>
          </form>
        )}
      </Card>

      <Card title="Adviser loads this term">
        <p className="mb-3 text-xs text-muted-light">
          Each adviser has a maximum number of advisees on their account (5 unless set otherwise). Going over it only shows a warning; it doesn&apos;t block the assignment.
        </p>
        {advisers.length === 0 ? (
          <Empty>
            No practicum adviser accounts yet. Create them in{" "}
            <Link href="/coordinator/accounts" className="font-medium text-action hover:underline">
              Accounts
            </Link>
            .
          </Empty>
        ) : (
          <Table head={["Adviser", "Load", "Students"]}>
            {advisers.map((a) => {
              const n = load.get(a.adviser_id!) ?? 0;
              const mine = rows.filter((r) => r.adviser_id === a.adviser_id);
              return (
                <tr key={a.id}>
                  <Td className="font-medium text-ink">{a.full_name}</Td>
                  <Td>{a.max_load && n > a.max_load ? <Pill tone="red">{n} (over max of {a.max_load})</Pill> : `${n} of ${a.max_load ?? "?"}`}</Td>
                  <Td>
                    {mine.map((r, i) => (
                      <span key={r.id}>
                        {i > 0 && ", "}
                        <Link href={`/coordinator/students/${r.id}`} className="text-action">
                          {r.student.full_name}
                        </Link>
                      </span>
                    ))}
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
