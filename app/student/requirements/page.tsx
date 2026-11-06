import { Card } from "@/components/ui/Card";
import { Empty, Flash } from "@/components/ui/Form";
import { RequirementList } from "@/components/practicum/Requirements";
import { getStudentBundle } from "@/lib/student";
import { phaseLocks } from "@/lib/practicum";
import type { PageProps } from "@/lib/flash";
import { uploadSubmission } from "@/app/student/actions";

export const dynamic = "force-dynamic";

export default async function StudentRequirementsPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const { bundle } = await getStudentBundle();
  if (!bundle) return <Empty>No practicum term is open yet.</Empty>;

  return (
    <>
      <Flash searchParams={searchParams} />
      <Card title="Practicum requirements">
        <p className="mb-5 text-xs text-muted-light">
          Upload each document as a PDF, image, or Word file (4 MB max). Files are encrypted and signed when stored, and checked for tampering when opened.
          Returned documents can be resubmitted; earlier versions are kept.
        </p>
        <RequirementList
          items={bundle.requirements}
          uploadAction={uploadSubmission}
          locks={phaseLocks(bundle.requirements, bundle.program?.phase_lock ?? false)}
        />
      </Card>
    </>
  );
}
