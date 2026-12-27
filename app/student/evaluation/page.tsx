import { Empty, Flash } from "@/components/ui/Form";
import Link from "next/link";
import { FileText } from "lucide-react";
import { RatingForm } from "@/components/practicum/RatingForm";
import { AnsweredCount } from "@/components/practicum/AnsweredCount";
import { EmptyLine, FormSheet, PageSection } from "@/components/practicum/StudentUi";
import { getStudentBundle } from "@/lib/student";
import { formatDate, type PageProps } from "@/lib/flash";
import { submitHostEvaluation } from "@/app/student/actions";
import { listCriteria } from "@/lib/db";

export const dynamic = "force-dynamic";

// The rating is about the whole placement, so it opens once the practicum is underway.
const OPEN_STATUSES = ["deployed", "completed", "not_completed"];

export default async function RateCompanyPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const { bundle } = await getStudentBundle();
  if (!bundle) return <Empty>No practicum term is open yet.</Empty>;
  const criteria = await listCriteria("host", true);
  const existing = bundle.evaluations.find((e) => e.kind === "host") ?? null;
  const open = Boolean(bundle.company) && OPEN_STATUSES.includes(bundle.placement.status);

  const ready = open && criteria.length > 0;

  return (
    <>
      <Flash searchParams={searchParams} />
      {/* The form on the left; the answered count, the 030K copy and who sees the answers on the right
          (function 11 review, aike 2026-12-13: "online plus 030K copy"). Stacked on a phone, the form first. */}
      <div className={ready ? "grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start" : ""}>
      {!open ? (
        <div className="max-w-3xl">
          <EmptyLine>Opens once you are placed and deployed with a company.</EmptyLine>
        </div>
      ) : (
      <PageSection
        id="rate"
        title={bundle.company ? `Rate ${bundle.company.name}` : "Host company evaluation"}
        help={existing ? `This is form OVPAA-030K. You rated it on ${formatDate(existing.created_at)}. Sending again replaces your rating.` : "This is form OVPAA-030K. Answer every statement, add your comments, then send."}
        className={ready ? "" : "max-w-3xl"}
      >
        {criteria.length === 0 ? (
          <EmptyLine>The questions aren&apos;t set up yet. Check back later.</EmptyLine>
        ) : (
          <FormSheet>
            <RatingForm
              id="rating-form"
              criteria={criteria}
              existing={existing}
              action={submitHostEvaluation}
              allowNA
              sectionComments
              legend="5 Strongly agree · 4 Agree · 3 Neutral · 2 Disagree · 1 Strongly disagree · NA Not applicable"
              submitLabel={existing ? "Update my rating" : "Send my rating"}
            />
          </FormSheet>
        )}
      </PageSection>
      )}
      {ready && (
        <aside className="space-y-6 lg:sticky lg:top-4">
          <PageSection id="progress" title="Your answers">
            <div className="space-y-4 rounded-[8px] border border-border bg-white p-4">
              <AnsweredCount formId="rating-form" total={criteria.length} />
              {existing ? (
                <Link href={`/forms/030k/${existing.id}`} target="_blank" className="inline-flex items-start gap-1.5 text-sm font-semibold text-action hover:underline">
                  <FileText size={14} aria-hidden="true" className="mt-0.5 shrink-0" /> Download my 030K
                </Link>
              ) : (
                <p className="text-xs text-muted">After you send, you can download your answers on form 030K to print or save as PDF.</p>
              )}
            </div>
          </PageSection>
          <PageSection id="who-sees" title="Who sees your answers">
            <ul className="list-disc space-y-2 rounded-[8px] border border-border bg-white p-4 pl-8 text-sm text-ink">
              <li>Your coordinator, adviser and the OSPGE see your full answers.</li>
              <li>Next year&apos;s students see only the company&apos;s average, never your name or comments.</li>
              <li>Your company supervisor does not see them.</li>
            </ul>
          </PageSection>
        </aside>
      )}
      </div>
    </>
  );
}
