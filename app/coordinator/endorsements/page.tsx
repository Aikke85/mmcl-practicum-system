import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { Button, Empty, Flash, Input, Table, Td } from "@/components/ui/Form";
import { listCompanies, listEndorsements } from "@/lib/db";
import { coordinatorRows } from "@/lib/coordinator";
import { ENDORSEMENT_LABEL, MOA_LABEL, MOA_TONE } from "@/lib/constants";
import { formatDate, type PageProps } from "@/lib/flash";
import { decideEndorsement } from "@/app/coordinator/actions";

export const dynamic = "force-dynamic";

export default async function CoordinatorEndorsementsPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const { rows } = await coordinatorRows();
  const byPlacement = new Map(rows.map((r) => [r.id, r]));
  const all = await listEndorsements(Array.from(byPlacement.keys()));
  const requests = all.filter((e) => e.status === "requested");
  const others = all.filter((e) => e.status !== "requested");
  const companies = new Map((await listCompanies(Array.from(new Set(requests.map((e) => e.company_id))))).map((c) => [c.id, c]));

  return (
    <>
      <Flash searchParams={searchParams} />
      <Card title={`Endorsement requests (${requests.length})`}>
        {requests.length === 0 ? (
          <Empty>No pending requests.</Empty>
        ) : (
          <ul className="space-y-3">
            {requests.map((e) => {
              const r = byPlacement.get(e.placement_id)!;
              const moa = companies.get(e.company_id)?.moa_status ?? "none";
              return (
                <li key={e.id} className="rounded-xl border border-border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        <Link href={`/coordinator/students/${r.id}`} className="hover:text-brand">
                          {r.student.full_name}
                        </Link>{" "}
                        <span className="font-normal text-muted">({r.program?.code})</span> → {e.company_name}
                      </p>
                      <p className="text-xs text-muted">
                        To {e.recipient_name}
                        {e.recipient_position ? `, ${e.recipient_position}` : ""} · {e.company_address ?? "no address"} · requested {formatDate(e.created_at)}
                      </p>
                      {e.source === "student" && <p className="mt-1 text-xs text-muted">Chosen by the student (preference {e.rank}).</p>}
                    </div>
                    <Pill tone={MOA_TONE[moa]}>{MOA_LABEL[moa]}</Pill>
                  </div>
                  <form action={decideEndorsement} className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
                    <input type="hidden" name="endorsement_id" value={e.id} />
                    <Input aria-label="Remarks" name="remarks" placeholder="Remarks (required when declining)" maxLength={500} />
                    <div className="flex gap-2">
                      <Button
                        name="decision"
                        value="issue"
                        variant="success"
                        className="whitespace-nowrap"
                        confirm={moa === "active" ? `Issue the endorsement letter to ${e.company_name}?` : `${e.company_name} has no active MOA (${MOA_LABEL[moa]}). Issue the letter anyway?`}
                      >
                        Issue letter
                      </Button>
                      <Button name="decision" value="decline" variant="danger" confirm="Decline this request? The student will be notified.">
                        Decline
                      </Button>
                    </div>
                  </form>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card title="Issued and closed">
        {others.length === 0 ? (
          <Empty>Nothing yet.</Empty>
        ) : (
          <Table head={["Reference", "Student", "Company", "Status", "Issued", ""]}>
            {others.map((e) => {
              const r = byPlacement.get(e.placement_id)!;
              const [label, tone] = ENDORSEMENT_LABEL[e.status];
              return (
                <tr key={e.id}>
                  <Td>{e.reference_no ?? "—"}</Td>
                  <Td>{r.student.full_name}</Td>
                  <Td>{e.company_name}</Td>
                  <Td>
                    <Pill tone={tone}>{label}</Pill>
                  </Td>
                  <Td>{formatDate(e.issued_at)}</Td>
                  <Td>
                    {e.reference_no && (
                      <Link href={`/endorsement/${e.id}`} target="_blank" className="text-xs font-semibold text-brand">
                        Letter
                      </Link>
                    )}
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
