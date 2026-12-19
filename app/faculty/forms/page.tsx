import { Download } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { BUTTON, BUTTON_BASE } from "@/components/ui/button-styles";
import { Empty, Flash } from "@/components/ui/Form";
import { listAdviserForms, listStages } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { PHASES, PHASE_LABEL } from "@/lib/constants";
import type { PageProps } from "@/lib/flash";

export const dynamic = "force-dynamic";

const ownProgram = (programId: string | null, mine: string | null) => programId === null || programId === mine;

/**
 * Adviser forms page (DUR-20, aike 2026-12-07). Two lists, kept apart:
 * the adviser's own forms (Settings > Adviser forms) and the students' blank forms (checklist items).
 * Both cover the adviser's program plus the all-program items. Download only.
 */
export default async function FacultyFormsPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const me = await requireRole("faculty");
  const [adviserForms, stages] = await Promise.all([listAdviserForms(), listStages()]);
  const mine = adviserForms.filter((f) => ownProgram(f.program_id, me.program_id));
  const studentForms = stages
    .filter((s) => s.active && s.requires_file && s.template_name && ownProgram(s.program_id, me.program_id))
    .sort((a, b) => PHASES.indexOf(a.phase) - PHASES.indexOf(b.phase) || a.sort - b.sort);

  return (
    <>
      <Flash searchParams={searchParams} />
      <Card title="Your forms">
        <p className="mb-4 text-xs text-muted-light">Blank forms for you to fill in as the practicum adviser. Students don&apos;t see these.</p>
        {mine.length === 0 ? (
          <Empty>The administrator hasn&apos;t uploaded any adviser forms yet.</Empty>
        ) : (
          <ul className="divide-y divide-border">
            {mine.map((f) => (
              <li key={f.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink">{f.name}</p>
                  <p className="text-[11px] text-muted-light">{f.file_name}</p>
                </div>
                <a href={`/api/adviser-forms/${f.id}`} className={`${BUTTON_BASE} ${BUTTON.primary} whitespace-nowrap`} aria-label={`Download ${f.name}`}>
                  <Download size={14} className="mr-1.5" /> Download
                </a>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card title="Your students' forms">
        <p className="mb-4 text-xs text-muted-light">The same blank forms your advisees download from their checklist, so you can guide them.</p>
        {studentForms.length === 0 ? (
          <Empty>No student forms have been uploaded for your program yet.</Empty>
        ) : (
          <ul className="divide-y divide-border">
            {studentForms.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink">
                    {s.code ? `${s.code} · ` : ""}
                    {s.title}
                  </p>
                  <p className="text-[11px] text-muted-light">{PHASE_LABEL[s.phase]}</p>
                </div>
                <a href={`/api/templates/${s.id}`} className={`${BUTTON_BASE} ${BUTTON.secondary} whitespace-nowrap`} aria-label={`Download ${s.title}`}>
                  <Download size={14} className="mr-1.5" /> Download
                </a>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
