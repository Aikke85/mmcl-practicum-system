import Link from "next/link";
import { Button, Empty, Flash } from "@/components/ui/Form";
import { EndorsementForm } from "@/components/practicum/EndorsementForm";
import { EmptyLine, FormSheet, PageSection, Sheet, StatusText } from "@/components/practicum/StudentUi";
import { getStudentBundle } from "@/lib/student";
import { formatDate, type PageProps } from "@/lib/flash";
import { ENDORSEMENT_LABEL } from "@/lib/constants";
import { reportEndorsementOutcome, requestEndorsement, withdrawEndorsement } from "@/app/student/actions";
import { listCompanies } from "@/lib/db";
import { slotsFullMessage } from "@/lib/endorsement-slots";

export const dynamic = "force-dynamic";

export default async function StudentEndorsementsPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const { bundle } = await getStudentBundle();
  if (!bundle) return <Empty>No practicum term is open yet.</Empty>;
  const companies = (await listCompanies()).filter((c) => c.moa_status === "active").map((c) => ({ id: c.id, name: c.name, location: [c.address, c.city].filter(Boolean).join(", "), contact_person: c.contact_person, contact_position: c.contact_position }));
  const preselect = searchParams?.company ?? "";
  const limit = bundle.program?.max_preferred_hte ?? 3;
  const requested = bundle.endorsements.filter((e) => e.status === "requested").length;
  const issued = bundle.endorsements.filter((e) => e.status === "issued").length;
  const open = requested + issued;
  // F1 (walk Student 7, 2026-12-14): at the limit the form can't be used, so it gives way to how to free a slot.
  const full = slotsFullMessage({ requested, issued, limit });
  const placedAt = bundle.company?.name ?? null;
  // PRE-14 (aike, 2026-12-13): once placed, the form is greyed out until the coordinator opens it again.
  const locked = Boolean(placedAt) && !bundle.placement.new_endorsement_allowed;

  const form = (
    <FormSheet>
      {locked ? (
        <p className="mb-4 text-sm text-muted">You&apos;re placed, so new requests are closed. If your placement changes, ask your coordinator to open a new request for you.</p>
      ) : (
        <p className="mb-4 text-sm text-muted">
          Up to {limit} open requests at a time. You have {open} open now.
        </p>
      )}
      <EndorsementForm action={requestEndorsement} companies={companies} preselect={preselect} source={searchParams?.source ?? "student"} disabled={locked || open >= limit} />
    </FormSheet>
  );

  const history = (
    <PageSection id="your-requests" title="Your requests">
      {bundle.endorsements.length === 0 ? (
        <EmptyLine>No requests yet. Ask for a letter above, then give it to the company.</EmptyLine>
      ) : (
        <Sheet>
          {bundle.endorsements.map((e) => {
            const [label, tone] = ENDORSEMENT_LABEL[e.status];
            const hasLetter = e.status === "issued" || e.status === "accepted" || e.status === "not_accepted";
            return (
              <li key={e.id} className="px-4 py-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">{e.company_name}</p>
                    <p className="text-xs text-muted">
                      For {e.recipient_name}
                      {e.recipient_position ? `, ${e.recipient_position}` : ""}. Requested {formatDate(e.created_at)}.
                    </p>
                    {e.remarks && <p className="mt-1 text-xs text-ink">Coordinator: {e.remarks}</p>}
                  </div>
                  <StatusText tone={tone}>{label}</StatusText>
                </div>
                {(hasLetter || e.status === "requested") && (
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
                    {hasLetter && (
                      <Link href={`/endorsement/${e.id}`} target="_blank" className="text-sm font-semibold text-action hover:underline">
                        View letter
                      </Link>
                    )}
                    {e.status === "requested" && (
                      <form action={withdrawEndorsement}>
                        <input type="hidden" name="endorsement_id" value={e.id} />
                        <Button variant="secondary" confirm="Withdraw this endorsement request?" className="min-h-11 sm:!min-h-9 !px-3 !py-1 text-xs">
                          Withdraw request
                        </Button>
                      </form>
                    )}
                    {e.status === "issued" && (
                      <form action={reportEndorsementOutcome} className="flex flex-wrap items-center gap-2">
                        <input type="hidden" name="endorsement_id" value={e.id} />
                        <span className="text-xs text-muted">Did the company accept you?</span>
                        <Button name="outcome" value="accepted" variant="success" className="min-h-11 sm:!min-h-9 !px-3 !py-1 text-xs" confirm="Confirm that this company accepted you? Your coordinator will be notified and this can't be undone here.">
                          Yes, accepted
                        </Button>
                        <Button name="outcome" value="not_accepted" variant="secondary" className="min-h-11 sm:!min-h-9 !px-3 !py-1 text-xs" confirm="Confirm that this company did not accept you?">
                          Not accepted
                        </Button>
                      </form>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </Sheet>
      )}
    </PageSection>
  );

  return (
    <>
      <Flash searchParams={searchParams} />
      {placedAt ? (
        <>
          {/* Placed: the history matters most; a new request is still possible but tucked away. */}
          <p className="border-l-4 border-success bg-white px-4 py-3 text-sm text-ink">
            You&apos;re placed at <strong>{placedAt}</strong>.{" "}
            {locked ? "You don't need another endorsement unless your placement changes." : "Your coordinator opened a new endorsement request for you."}
          </p>
          {history}
          <details className="group" open={!locked}>
            <summary className="cursor-pointer list-none text-sm font-semibold text-action hover:underline">
              <span className="mr-1 inline-block transition-transform group-open:rotate-90">›</span>Request another endorsement
            </summary>
            <div className="mt-3">{form}</div>
          </details>
        </>
      ) : full ? (
        <>
          <p className="border-l-4 border-warn bg-white px-4 py-3 text-sm text-ink">{full}</p>
          {history}
        </>
      ) : (
        <>
          <PageSection id="request" title="Ask for an endorsement letter" help="The school writes a letter to the company you name. You give it to them when you apply.">
            {form}
          </PageSection>
          {history}
        </>
      )}
    </>
  );
}
