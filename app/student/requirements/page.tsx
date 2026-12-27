import { Download } from "lucide-react";
import { Empty, Flash } from "@/components/ui/Form";
import { StudentRequirements } from "@/components/practicum/StudentRequirements";
import { PageSection } from "@/components/practicum/StudentUi";
import { getStudentBundle } from "@/lib/student";
import { stepLocks } from "@/lib/phases";
import type { PageProps } from "@/lib/flash";
import { uploadSubmission } from "@/app/student/actions";

export const dynamic = "force-dynamic";

export default async function StudentRequirementsPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const { bundle } = await getStudentBundle();
  if (!bundle) return <Empty>No practicum term is open yet.</Empty>;
  const forms = bundle.requirements.filter((i) => i.requirement.template_name).map((i) => i.requirement);
  return (
    <>
      <Flash searchParams={searchParams} />
      {/* The list on the left, the blank forms and how review works on the right (aike, 2026-12-13: the page
          was left-heavy with an empty right side). Stacked on a phone, the list first. */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        {/* The count ("You have completed N of M documents") is shown once, at the top of the task list. */}
        <PageSection id="documents" title="Your documents" help="Open a document to upload it, see the coordinator's remarks, or download its blank form.">
          <StudentRequirements items={bundle.requirements} locks={stepLocks(bundle.steps, bundle.program?.phase_lock ?? false)} upload={uploadSubmission} />
        </PageSection>
        <aside className="space-y-6 lg:sticky lg:top-4">
          <PageSection id="blank-forms" title="Blank forms">
            <div className="rounded-[8px] border border-border bg-white p-4">
              {forms.length === 0 ? (
                <p className="text-sm text-muted">No blank forms have been uploaded yet. Ask your coordinator for a copy.</p>
              ) : (
                <ul className="space-y-2.5">
                  {forms.map((r) => (
                    <li key={r.id}>
                      <a href={`/api/templates/${r.id}`} className="inline-flex items-start gap-1.5 text-sm font-semibold text-action hover:underline">
                        <Download size={14} aria-hidden="true" className="mt-0.5 shrink-0" /> {r.title}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </PageSection>
          <PageSection id="how-review-works" title="How it works">
            <ol className="list-decimal space-y-2 rounded-[8px] border border-border bg-white p-4 pl-8 text-sm text-ink">
              <li>Open a document and upload your file.</li>
              <li>Your coordinator approves it, or returns it with remarks.</li>
              <li>A returned document moves to the top. Fix it and upload it again.</li>
              <li>Keep the signed original of any form that asks for it.</li>
            </ol>
          </PageSection>
        </aside>
      </div>
    </>
  );
}
