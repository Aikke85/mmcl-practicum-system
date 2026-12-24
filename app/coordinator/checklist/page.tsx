import { Download, Send } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { BUTTON, BUTTON_BASE } from "@/components/ui/button-styles";
import { Button, Empty, Flash, Input, Select, SourceNote } from "@/components/ui/Form";
import { listAdviserForms, listPrograms, listStages } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { PHASES, PHASE_LABEL } from "@/lib/constants";
import type { PageProps } from "@/lib/flash";
import { sendAdviserForm, sendStageTemplate } from "@/app/coordinator/forms-actions";

export const dynamic = "force-dynamic";

/**
 * Checklist and documents (coordinator view, added 2026-11-10).
 *
 * A read-only reminder of the steps and documents the school requires, like the IRR
 * but inside the system. Only an administrator changes the list (Settings); the
 * coordinator follows it. Where an administrator attached the blank form, the
 * coordinator can download it or send its link to their interns, advisers or
 * company supervisors (sendStageTemplate in forms-actions.ts).
 */
export default async function ChecklistPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const me = await requireStaff();
  const isAdmin = me.role === "admin";
  const [stages, programs, adviserForms] = await Promise.all([listStages(), listPrograms(), listAdviserForms()]);
  const code = new Map(programs.map((p) => [p.id, p.code]));
  const mine = stages.filter((s) => s.active && (isAdmin || s.program_id === null || s.program_id === me.program_id));
  const myAdviserForms = adviserForms.filter((f) => isAdmin || f.program_id === null || f.program_id === me.program_id);

  return (
    <>
      <Flash searchParams={searchParams} />
      <Card title="Checklist and documents">
        <p className="text-xs text-muted-light">
          The steps and documents the school requires for {isAdmin ? "every program" : `${code.get(me.program_id ?? "") ?? "your program"}`}, in order. This list is
          set by the administrator from the current guidelines; the practicum coordinator follows it. Each item shows where it comes from, and some are still
          being confirmed with the school.
        </p>
      </Card>
      {mine.length === 0 && <Empty>No checklist items have been set for your program yet.</Empty>}
      {PHASES.map((phase) => {
        const items = mine.filter((s) => s.phase === phase).sort((a, b) => a.sort - b.sort);
        if (items.length === 0) return null;
        return (
          <Card key={phase} title={PHASE_LABEL[phase]}>
            <ol className="space-y-3">
              {items.map((s, i) => (
                <li key={s.id} className="rounded-xl border border-border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    {/* basis-64: on a phone the buttons wrap below instead of squeezing the title (sweep, 2026-12-13). */}
                    <div className="flex min-w-0 flex-1 basis-64 gap-3">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface text-xs font-semibold text-muted">{i + 1}</span>
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-ink">
                          {s.code ? `${s.code} · ` : ""}
                          {s.title}
                        </h3>
                        {isAdmin && <p className="mt-0.5 text-[11px] text-muted-light">{s.program_id ? code.get(s.program_id) : "All programs"}</p>}
                        {s.description && <p className="mt-1 text-sm text-muted">{s.description}</p>}
                        {/* The source stays so the coordinator can check the item against the school's current mandate. */}
                        <p className="mt-1">
                          <SourceNote source={s.source} verification={s.verification} />
                        </p>
                      </div>
                    </div>
                    {/* Send and Download appear only on items that are forms (documents the student submits). */}
                    {s.requires_file &&
                      (s.template_name ? (
                        <div className="flex shrink-0 gap-2">
                          <details className="group">
                            <summary className={`${BUTTON_BASE} ${BUTTON.secondary} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
                              <Send size={14} className="mr-1.5" /> Send
                            </summary>
                            <form action={sendStageTemplate} className="mt-2 grid w-[min(80vw,320px)] gap-2 rounded-xl border border-border bg-white p-3 text-left">
                              <input type="hidden" name="stage_id" value={s.id} />
                              <Select aria-label="Send to" name="target" required defaultValue="">
                                <option value="" disabled>
                                  Send to…
                                </option>
                                <option value="students">My student interns</option>
                                <option value="advisers">Practicum advisers</option>
                                <option value="supervisors">Company supervisors of my interns</option>
                              </Select>
                              <Input aria-label="Note (optional)" name="note" maxLength={500} placeholder="Note (optional), e.g. Submit by Friday" />
                              <Button pendingText="Sending…" confirm="Send this form to everyone in the selected group now?">
                                Send form
                              </Button>
                            </form>
                          </details>
                          <a href={`/api/templates/${s.id}`} className={`${BUTTON_BASE} ${BUTTON.primary} whitespace-nowrap`}>
                            <Download size={14} className="mr-1.5" /> Download
                          </a>
                        </div>
                      ) : (
                        <div className="shrink-0 text-right">
                          <div className="flex gap-2" title="The admin hasn't uploaded this form yet">
                            <button type="button" disabled className={`${BUTTON_BASE} ${BUTTON.secondary} cursor-not-allowed opacity-50`}>
                              <Send size={14} className="mr-1.5" /> Send
                            </button>
                            <button type="button" disabled className={`${BUTTON_BASE} ${BUTTON.primary} cursor-not-allowed opacity-50`}>
                              <Download size={14} className="mr-1.5" /> Download
                            </button>
                          </div>
                          <p className="mt-1 text-[11px] text-muted-light">The admin hasn&apos;t uploaded this form yet.</p>
                        </div>
                      ))}
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        );
      })}
      {/* Adviser forms (DUR-20): the adviser's own blank forms, apart from the students' checklist. Uploaded by the admin in Settings. */}
      <Card title="Adviser forms">
        <p className="mb-3 text-xs text-muted-light">
          Blank forms the practicum advisers fill in themselves. Advisers also find them under Forms in their menu. Students don&apos;t see these.
        </p>
        {myAdviserForms.length === 0 ? (
          <Empty>The administrator hasn&apos;t uploaded any adviser forms yet.</Empty>
        ) : (
          <ul className="space-y-3">
            {myAdviserForms.map((f) => (
              <li key={f.id} className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border p-4">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-ink">{f.name}</h3>
                  <p className="mt-0.5 text-[11px] text-muted-light">
                    {f.program_id ? code.get(f.program_id) : "All programs"} · {f.file_name}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <details className="group">
                    <summary className={`${BUTTON_BASE} ${BUTTON.secondary} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
                      <Send size={14} className="mr-1.5" /> Send
                    </summary>
                    <form action={sendAdviserForm} className="mt-2 grid w-[min(80vw,320px)] gap-2 rounded-xl border border-border bg-white p-3 text-left">
                      <input type="hidden" name="form_id" value={f.id} />
                      <p className="text-xs text-muted">Goes to the practicum advisers{isAdmin ? " of this form's program" : " in your program"}.</p>
                      <Input aria-label="Note (optional)" name="note" maxLength={500} placeholder="Note (optional), e.g. Submit after each visit" />
                      <Button pendingText="Sending…" confirm="Send this form to the practicum advisers now?">
                        Send to advisers
                      </Button>
                    </form>
                  </details>
                  <a href={`/api/adviser-forms/${f.id}`} className={`${BUTTON_BASE} ${BUTTON.primary} whitespace-nowrap`} aria-label={`Download ${f.name}`}>
                    <Download size={14} className="mr-1.5" /> Download
                  </a>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
