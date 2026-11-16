import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { Button, Empty, Field, Flash, Select, Table, Td } from "@/components/ui/Form";
import { CompanyMap } from "@/components/practicum/CompanyMap";
import { listProfiles, queryPlacements } from "@/lib/db";
import { coordinatorRows } from "@/lib/coordinator";
import type { PageProps } from "@/lib/flash";
import { assignAdviser } from "@/app/coordinator/actions";

export const dynamic = "force-dynamic";

export default async function FacultyAssignmentPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const { me, term, rows } = await coordinatorRows();
  // Loads count every program's active students this term (deactivated students are left out).
  const [allAdvisers, allPlacements] = await Promise.all([
    listProfiles({ role: "faculty", activeOnly: true }),
    term ? queryPlacements({ termId: term.id }) : Promise.resolve([]),
  ]);
  const advisers = allAdvisers.filter((a) => a.adviser_id && (me.role === "admin" || a.program_id === me.program_id));
  const load = new Map<string, number>();
  for (const p of allPlacements) if (p.adviser_id) load.set(p.adviser_id, (load.get(p.adviser_id) ?? 0) + 1);
  const unassigned = rows.filter((r) => !r.adviser_id && r.status !== "withdrawn");

  return (
    <>
      <Flash searchParams={searchParams} />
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
                    {a.full_name} ({load.get(a.adviser_id!) ?? 0} of max {a.max_load ?? "?"})
                  </option>
                ))}
              </Select>
            </Field>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {unassigned.map((r) => (
                <label key={r.id} className="flex items-start gap-2 rounded-lg border border-border p-3 text-sm has-[:checked]:border-brand has-[:checked]:bg-brand-soft">
                  <input type="checkbox" name="placement_id" value={r.id} className="mt-1 accent-brand" />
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
          Each adviser has a maximum load on their account (default 5, from the 2016 IRR). Going over it only shows a warning, because the current rule is
          unconfirmed (matrix W-5).
        </p>
        {advisers.length === 0 ? (
          <Empty>No practicum adviser accounts yet. Create them in Accounts.</Empty>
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
                        <Link href={`/coordinator/students/${r.id}`} className="text-brand">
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

      <Card title="Where students are placed">
        <CompanyMap companies={Array.from(new Map(rows.filter((r) => r.company).map((r) => [r.company!.id, r.company!])).values())} />
      </Card>
    </>
  );
}
