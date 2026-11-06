import { Card } from "@/components/ui/Card";
import { Empty, Flash } from "@/components/ui/Form";
import { RatingForm } from "@/components/practicum/RatingForm";
import { getStudentBundle } from "@/lib/student";
import { formatDateTime, type PageProps } from "@/lib/flash";
import { submitHostEvaluation } from "@/app/student/actions";
import { listCriteria } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function HostEvaluationPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const { bundle } = await getStudentBundle();
  if (!bundle) return <Empty>No practicum term is open yet.</Empty>;
  const criteria = await listCriteria("host", true);
  const existing = bundle.evaluations.find((e) => e.kind === "host") ?? null;

  return (
    <>
      <Flash searchParams={searchParams} />
      <Card title={bundle.company ? `Evaluate your host: ${bundle.company.name}` : "Host evaluation"}>
        {!bundle.company ? (
          <Empty>You can evaluate your host company once you are placed.</Empty>
        ) : criteria.length === 0 ? (
          <Empty>The coordinator has not set up the host evaluation criteria yet.</Empty>
        ) : (
          <>
            <p className="mb-4 text-xs text-muted-light">
              Rate your practicum experience at this company (1 = poor, 5 = excellent). Results are averaged per company for the coordinator and OSPAGE.
              {existing ? ` Last submitted ${formatDateTime(existing.created_at)}; submitting again updates it.` : ""}
            </p>
            <RatingForm criteria={criteria} existing={existing} action={submitHostEvaluation} submitLabel={existing ? "Update evaluation" : "Submit evaluation"} />
          </>
        )}
      </Card>
    </>
  );
}
