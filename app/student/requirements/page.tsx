import { Empty, Flash } from "@/components/ui/Form";
import { StudentRequirements } from "@/components/practicum/StudentRequirements";
import { PageSection } from "@/components/practicum/StudentUi";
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
      {/* The count ("You have completed N of M documents") is shown once, at the top of the task list. */}
      <PageSection id="documents" title="Your documents" help="Open a document to upload it, see the coordinator's remarks, or download its blank form." className="max-w-4xl">
        <StudentRequirements items={bundle.requirements} locks={phaseLocks(bundle.requirements, bundle.program?.phase_lock ?? false)} upload={uploadSubmission} />
      </PageSection>
    </>
  );
}
