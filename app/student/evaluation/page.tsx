import { Empty, Flash } from "@/components/ui/Form";
import { RatingForm } from "@/components/practicum/RatingForm";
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

  return (
    <>
      <Flash searchParams={searchParams} />
      <PageSection
        id="rate"
        title={bundle.company ? `Rate ${bundle.company.name}` : "Rate your company"}
        help={open ? (existing ? `You rated it on ${formatDate(existing.created_at)}. Sending again replaces your rating.` : "This is form OVPAA-030K. Your answers help next year's students choose: they see only the average, never your name or comments. Your coordinator, adviser and the OSPGE see your full answers.") : undefined}
        className="max-w-3xl"
      >
        {!open ? (
          <EmptyLine>Opens when your practicum is underway.</EmptyLine>
        ) : criteria.length === 0 ? (
          <EmptyLine>The questions aren&apos;t set up yet. Check back later.</EmptyLine>
        ) : (
          <FormSheet>
            <RatingForm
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
    </>
  );
}
