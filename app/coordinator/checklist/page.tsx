import { Download, FileText, ListChecks } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { BUTTON, BUTTON_BASE } from "@/components/ui/button-styles";
import { Button, Empty, Flash, Input, Select, SourceNote } from "@/components/ui/Form";
import { listPrograms, listStages } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { PHASES, PHASE_LABEL } from "@/lib/constants";
import type { PageProps } from "@/lib/flash";
import { sendStageTemplate } from "@/app/coordinator/forms-actions";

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
  const [stages, programs] = await Promise.all([listStages(), listPrograms()]);
  const code = new Map(programs.map((p) => [p.id, p.code]));
  const mine = stages.filter((s) => s.active && (isAdmin || s.program_id === null || s.program_id === me.program_id));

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
                    <div className="flex min-w-0 gap-3">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface text-xs font-semibold text-muted">{i + 1}</span>
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-ink">
                          {s.code ? `${s.code} · ` : ""}
                          {s.title}
                        </h3>
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          <Pill tone={s.requires_file ? "blue" : "neutral"}>
                            {s.requires_file ? <FileText size={11} className="mr-1 inline" /> : <ListChecks size={11} className="mr-1 inline" />}
                            {s.requires_file ? "Document the student submits" : s.auto_key ? "Step (updates automatically)" : "Step the coordinator ticks"}
                          </Pill>
                          {s.physical_original && <Pill tone="amber">Signed original kept on paper</Pill>}
                          {isAdmin && <Pill>{s.program_id ? code.get(s.program_id) : "All programs"}</Pill>}
                        </div>
                        {s.description && <p className="mt-2 text-sm text-muted">{s.description}</p>}
                        {s.responsible && <p className="mt-1 text-xs text-muted">Handled by: {s.responsible}</p>}
                        <p className="mt-1">
                          <SourceNote source={s.source} verification={s.verification} />
                        </p>
                      </div>
                    </div>
                    {s.template_name ? (
                      <a href={`/api/templates/${s.id}`} className={`${BUTTON_BASE} ${BUTTON.secondary} whitespace-nowrap`}>
                        <Download size={14} className="mr-1.5" /> Download form
                      </a>
                    ) : (
                      <span className="text-[11px] text-muted-light">No blank form uploaded yet</span>
                    )}
                  </div>
                  {s.template_name && (
                    <details className="mt-3">
                      <summary className="cursor-pointer text-xs font-semibold text-brand">Send this form to…</summary>
                      <form action={sendStageTemplate} className="mt-3 grid gap-2 sm:grid-cols-[220px_1fr_auto]">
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
                        <Button variant="secondary" pendingText="Sending…" confirm="Send this form to everyone in the selected group now?">
                          Send
                        </Button>
                      </form>
                    </details>
                  )}
                </li>
              ))}
            </ol>
          </Card>
        );
      })}
    </>
  );
}
