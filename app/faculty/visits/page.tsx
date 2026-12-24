import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Empty, Table, Td } from "@/components/ui/Form";
import { PracticumMap } from "@/components/practicum/PracticumMap";
import { db, listCompanies, listPostings, mapVisit } from "@/lib/db";
import { adviserPins, plainPins, unlocatedCompanies } from "@/lib/map";
import { todayManila } from "@/lib/time";
import { requireRole } from "@/lib/auth";
import { getCurrentTerm } from "@/lib/practicum";
import { listPlacements } from "@/lib/lists";
import { formatDate } from "@/lib/flash";
import { ENDORSE_NEXT_BATCH, VISIT_MODE_LABEL } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function FacultyVisitsPage() {
  const me = await requireRole("faculty");
  const [term, visitsRes, companies, postings] = await Promise.all([
    getCurrentTerm(),
    me.adviser_id
      ? db().from("progress_report").select("*").eq("adviser_id", me.adviser_id).order("visit_date", { ascending: false })
      : Promise.resolve({ data: [] }),
    listCompanies(),
    listPostings({ openOnly: true }),
  ]);
  const rows = term && me.adviser_id ? await listPlacements(term.id, { adviserId: me.adviser_id }) : [];
  const visits = (visitsRes.data ?? []).map(mapVisit);
  const byPlacement = new Map(rows.map((r) => [r.id, r]));
  // MAP-4: their advisees' companies marked by the visit log; MAP-7: the student-style map.
  const visited = new Set(visits.map((v) => v.placement_id));
  const notVisited = rows.filter((r) => r.status !== "withdrawn" && r.company && !visited.has(r.id));
  const today = todayManila();
  const openPostings = postings.filter((p) => (p.program_id === null || p.program_id === me.program_id) && (!p.closes_on || p.closes_on >= today));

  return (
    <>
      <Card title="Companies to visit">
        <PracticumMap
          views={[
            { key: "visits", label: "My visits", pins: adviserPins(rows, visited) },
            { key: "plain", label: "Plain map", pins: plainPins(companies, openPostings) },
          ]}
          unlocated={unlocatedCompanies(rows)}
          emptyText="None of your advisees has a company with a location yet."
        />
        {notVisited.length > 0 && (
          <ul className="mt-4 space-y-1 text-xs">
            {notVisited.map((r) => (
              <li key={r.id}>
                Not yet visited:{" "}
                <Link href={`/faculty/students/${r.id}`} className="font-medium text-action hover:underline">
                  {r.student.full_name}
                </Link>{" "}
                at {r.company!.name}
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card title="All my visit logs">
        {visits.length === 0 ? (
          <Empty>
            No visits logged yet.{" "}
            <Link href="/faculty" className="font-medium text-action hover:underline">
              Open a student
            </Link>{" "}
            to log one.
          </Empty>
        ) : (
          <Table head={["Date", "Student", "Company", "Mode", "Endorse next batch"]}>
            {visits.map((v) => {
              const r = byPlacement.get(v.placement_id);
              return (
                <tr key={v.id}>
                  <Td>{formatDate(v.visit_date)}</Td>
                  <Td>{r ? <Link href={`/faculty/students/${r.id}`} className="text-action">{r.student.full_name}</Link> : "Past or reassigned"}</Td>
                  <Td>{r?.company?.name ?? "—"}</Td>
                  <Td>{v.mode ? VISIT_MODE_LABEL[v.mode] : "—"}</Td>
                  <Td>{ENDORSE_NEXT_BATCH[v.endorse_next_batch][0]}</Td>
                </tr>
              );
            })}
          </Table>
        )}
      </Card>
    </>
  );
}
