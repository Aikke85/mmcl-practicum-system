import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { Button, Empty, Flash, Input, Table, Td } from "@/components/ui/Form";
import { KeepDraft } from "@/components/ui/KeepDraft";
import { StatusText } from "@/components/practicum/StudentUi";
import { listCompanies, listEndorsements } from "@/lib/db";
import { coordinatorRows } from "@/lib/coordinator";
import { ENDORSEMENT_LABEL, MOA_LABEL, MOA_TONE } from "@/lib/constants";
import { formatDate, type PageProps } from "@/lib/flash";
import { NOT_ACCEPTED_NEXT_LABEL, notAcceptedRows } from "@/lib/pre-practicum";
import { decideEndorsement } from "@/app/coordinator/actions";

export const dynamic = "force-dynamic";

export default async function CoordinatorEndorsementsPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const { rows } = await coordinatorRows();
  const byPlacement = new Map(rows.map((r) => [r.id, r]));
  const all = await listEndorsements(Array.from(byPlacement.keys()));
  const requests = all.filter((e) => e.status === "requested");
  // Issued letters (newest first) are what coordinators look up; requests that never became a
  // letter (withdrawn, not approved) are folded away below them.
  const issued = all.filter((e) => e.reference_no).sort((a, b) => (b.issued_at ?? "").localeCompare(a.issued_at ?? ""));
  const closed = all.filter((e) => e.status !== "requested" && !e.reference_no).sort((a, b) => b.created_at.localeCompare(a.created_at));
  // PRE-8: students a company did not accept, and whether they have moved on since.
  const notAccepted = notAcceptedRows(all, (id) => Boolean(byPlacement.get(id)?.company_id));
  const waitingAfterNo = notAccepted.filter((n) => n.next === "nothing_yet").length;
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
                        <Link href={`/coordinator/students/${r.id}`} className="hover:text-action">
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
                    <KeepDraft id={`endorsement-${e.id}`} />
                    <input type="hidden" name="endorsement_id" value={e.id} />
                    <Input aria-label="Remarks" name="remarks" placeholder="Remarks (required when declining)" maxLength={500} />
                    <div className="flex gap-2">
                      <Button
                        name="decision"
                        value="issue"
                        variant="success"
                        className="whitespace-nowrap"
                        confirm={moa === "active" ? `Issue the endorsement letter to ${e.company_name}?` : `${e.company_name} has no active Memorandum of Agreement (${MOA_LABEL[moa]}). Issue the letter anyway?`}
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

      <Card title={`Letters issued (${issued.length})`}>
        {issued.length === 0 ? (
          <Empty>No letters issued yet.</Empty>
        ) : (
          <Table label="Letters issued" head={["Student → company", "Reference", "Issued", "Company's answer", ""]}>
            {issued.map((e) => {
              const r = byPlacement.get(e.placement_id)!;
              const [label, tone] = ENDORSEMENT_LABEL[e.status];
              return (
                <tr key={e.id}>
                  <Td className="font-medium text-ink">
                    {r.student.full_name} → {e.company_name}
                  </Td>
                  <Td className="whitespace-nowrap">{e.reference_no}</Td>
                  <Td className="whitespace-nowrap">{formatDate(e.issued_at)}</Td>
                  <Td>
                    {/* A letter still waiting for the company's answer is the only state worth a pill. */}
                    {e.status === "issued" ? <Pill tone={tone}>Waiting for the company</Pill> : <StatusText tone={tone}>{label}</StatusText>}
                  </Td>
                  <Td>
                    <Link href={`/endorsement/${e.id}`} target="_blank" className="inline-flex min-h-6 items-center whitespace-nowrap text-xs font-semibold text-action">
                      View letter
                    </Link>
                  </Td>
                </tr>
              );
            })}
          </Table>
        )}
      </Card>

      <Card title={`Not accepted by the company (${notAccepted.length})`}>
        {notAccepted.length === 0 ? (
          <Empty>No student has reported a company that did not accept them.</Empty>
        ) : (
          <>
            <p className="mb-3 text-sm text-muted">
              {waitingAfterNo === 0
                ? "Every student here has a new request or a company."
                : `${waitingAfterNo} student${waitingAfterNo === 1 ? " has" : "s have"} no new request yet. They are listed first.`}
            </p>
            <Table label="Not accepted by the company" head={["Student", "Company that did not accept", "Reported", "Since then"]}>
              {notAccepted.map(({ endorsement: e, next }) => {
                const r = byPlacement.get(e.placement_id)!;
                return (
                  <tr key={e.id}>
                    <Td>
                      <Link href={`/coordinator/students/${r.id}`} className="font-medium text-ink hover:text-navy hover:underline">
                        {r.student.full_name}
                      </Link>
                      {r.program?.code && <span className="text-xs text-muted"> ({r.program.code})</span>}
                    </Td>
                    <Td>
                      {e.company_name}
                      {e.reference_no && <p className="text-[11px] text-muted-light">Letter {e.reference_no}</p>}
                    </Td>
                    <Td className="whitespace-nowrap">{e.answered_at ? formatDate(e.answered_at) : "—"}</Td>
                    <Td>
                      {next === "nothing_yet" ? (
                        <Pill tone="amber">{NOT_ACCEPTED_NEXT_LABEL[next]}</Pill>
                      ) : (
                        <StatusText tone={next === "placed" ? "green" : "neutral"}>{NOT_ACCEPTED_NEXT_LABEL[next]}</StatusText>
                      )}
                    </Td>
                  </tr>
                );
              })}
            </Table>
          </>
        )}
      </Card>

      {closed.length > 0 && (
        <details className="group rounded-[8px] border border-border bg-white px-5 py-4">
          <summary className="cursor-pointer list-none text-sm font-semibold text-ink">
            <span className="mr-2 inline-block text-action transition-transform group-open:rotate-90">›</span>
            Requests not issued ({closed.length}): withdrawn by the student or not approved
          </summary>
          <ul className="mt-3 divide-y divide-border text-sm">
            {closed.map((e) => {
              const r = byPlacement.get(e.placement_id)!;
              const [label, tone] = ENDORSEMENT_LABEL[e.status];
              return (
                <li key={e.id} className="flex flex-wrap items-baseline justify-between gap-2 py-2">
                  <span>
                    {r.student.full_name} → {e.company_name}
                    <span className="text-xs text-muted"> · requested {formatDate(e.created_at)}</span>
                    {e.remarks && <span className="block text-xs text-muted">Remarks: {e.remarks}</span>}
                  </span>
                  <StatusText tone={tone}>{label}</StatusText>
                </li>
              );
            })}
          </ul>
        </details>
      )}
    </>
  );
}
