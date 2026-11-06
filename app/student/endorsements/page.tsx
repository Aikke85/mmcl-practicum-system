import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { Button, Empty, Field, Flash, Input, Select } from "@/components/ui/Form";
import { getStudentBundle } from "@/lib/student";
import { formatDate, type PageProps } from "@/lib/flash";
import { ENDORSEMENT_LABEL } from "@/lib/constants";
import { reportEndorsementOutcome, requestEndorsement, withdrawEndorsement } from "@/app/student/actions";
import { listCompanies } from "@/lib/db";

export const dynamic = "force-dynamic";


export default async function StudentEndorsementsPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const { bundle } = await getStudentBundle();
  if (!bundle) return <Empty>No practicum term is open yet.</Empty>;
  const companies = (await listCompanies()).filter((c) => c.moa_status === "active");
  const preselect = searchParams?.company ?? "";
  const limit = bundle.program?.max_preferred_hte ?? 3;
  const open = bundle.endorsements.filter((e) => e.status === "requested" || e.status === "issued").length;

  return (
    <>
      <Flash searchParams={searchParams} />
      <Card title="Request an endorsement letter">
        <p className="mb-4 text-xs text-muted-light">
          You can have up to {limit} open requests at a time ({open} open now).
          {bundle.program?.max_preferred_hte_source ? ` Limit source: ${bundle.program.max_preferred_hte_source}.` : ""} The letter is addressed to the person
          you name below.
        </p>
        <form action={requestEndorsement} className="grid gap-4 md:grid-cols-2">
          <input type="hidden" name="source" value={searchParams?.source ?? "student"} />
          <Field label="Partner company (active MOA)" hint="Or leave blank and type a company that is not on the list.">
            <Select name="company_id" defaultValue={preselect}>
              <option value="">Other company (not listed)</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Company name (only if not listed)">
            <Input name="company_name" maxLength={200} />
          </Field>
          <Field label="Company address" hint="Leave blank to use the address on file for listed companies.">
            <Input name="company_address" maxLength={300} />
          </Field>
          <Field label="Recipient name">
            <Input name="recipient_name" required maxLength={150} />
          </Field>
          <Field label="Recipient position">
            <Input name="recipient_position" maxLength={150} placeholder="e.g. HR Manager" />
          </Field>
          <div className="flex items-end">
            <Button disabled={open >= limit}>Send request</Button>
          </div>
        </form>
      </Card>

      <Card title="My endorsement requests">
        {bundle.endorsements.length === 0 ? (
          <Empty>No requests yet.</Empty>
        ) : (
          <ul className="space-y-3">
            {bundle.endorsements.map((e) => {
              const [label, tone] = ENDORSEMENT_LABEL[e.status];
              return (
                <li key={e.id} className="rounded-xl border border-border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-ink">{e.company_name}</p>
                      <p className="text-xs text-muted">
                        To {e.recipient_name}
                        {e.recipient_position ? `, ${e.recipient_position}` : ""} · requested {formatDate(e.created_at)}
                      </p>
                      {e.remarks && <p className="mt-1 text-xs text-muted">Coordinator: {e.remarks}</p>}
                    </div>
                    <Pill tone={tone}>{label}</Pill>
                  </div>
                  {e.status === "requested" && (
                    <form action={withdrawEndorsement} className="mt-3">
                      <input type="hidden" name="endorsement_id" value={e.id} />
                      <Button variant="secondary" confirm="Withdraw this endorsement request?">
                        Withdraw request
                      </Button>
                    </form>
                  )}
                  {e.status === "issued" && (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Link href={`/endorsement/${e.id}`} target="_blank" className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-ink hover:bg-surface">
                        View / print letter
                      </Link>
                      <form action={reportEndorsementOutcome} className="flex gap-2">
                        <input type="hidden" name="endorsement_id" value={e.id} />
                        <Button name="outcome" value="accepted" variant="success" confirm="Confirm that this company accepted you? Your coordinator will be notified and this can't be undone here.">
                          I was accepted
                        </Button>
                        <Button name="outcome" value="not_accepted" variant="secondary" confirm="Confirm that this company did not accept you?">
                          Not accepted
                        </Button>
                      </form>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </>
  );
}
