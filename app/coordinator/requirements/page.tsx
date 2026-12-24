import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Button, Empty, Flash, Input } from "@/components/ui/Form";
import { KeepDraft } from "@/components/ui/KeepDraft";
import { FileLink } from "@/components/practicum/Requirements";
import { db, listStages, mapSubmission } from "@/lib/db";
import { coordinatorRows } from "@/lib/coordinator";
import { PHASE_LABEL } from "@/lib/constants";
import { formatDateTime, type PageProps } from "@/lib/flash";
import { reviewSubmission } from "@/app/coordinator/actions";
import type { Submission } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function RequirementsQueuePage(props: PageProps) {
  const searchParams = await props.searchParams;
  const { rows } = await coordinatorRows();
  const byPlacement = new Map(rows.map((r) => [r.id, r]));
  const [{ data: subs }, stages] = await Promise.all([
    rows.length ? db().from("student_stage_submission").select("*").in("placement_id", Array.from(byPlacement.keys())).order("submitted_at") : Promise.resolve({ data: [] }),
    listStages(),
  ]);
  const reqById = new Map(stages.map((r) => [r.id, r]));
  const latest = new Map<string, Submission>();
  for (const s of (subs ?? []).map(mapSubmission)) {
    const key = `${s.placement_id}:${s.stage_id}`;
    if (!latest.has(key) || latest.get(key)!.version < s.version) latest.set(key, s);
  }
  const queue = Array.from(latest.values()).filter((s) => s.status === "pending" && s.file_path);

  return (
    <>
      <Flash searchParams={searchParams} />
      <Card title={`Documents waiting for review (${queue.length})`}>
        {queue.length === 0 ? (
          <Empty>Nothing to review.</Empty>
        ) : (
          <ul className="space-y-3">
            {queue.map((s) => {
              const r = byPlacement.get(s.placement_id)!;
              const req = reqById.get(s.stage_id);
              return (
                <li key={s.id} className="rounded-xl border border-border p-4">
                  <p className="text-sm font-semibold text-ink">
                    {req?.code && <span className="mr-1 text-muted">{req.code}</span>}
                    {req?.title}
                    <span className="ml-2 text-xs font-normal text-muted-light">{req ? PHASE_LABEL[req.phase] : ""}</span>
                  </p>
                  <p className="text-xs text-muted">
                    <Link href={`/coordinator/students/${r.id}`} className="font-medium text-ink hover:text-action">
                      {r.student.full_name}
                    </Link>{" "}
                    · {r.program?.code} · submitted {formatDateTime(s.created_at)}
                    {s.version > 1 ? ` · resubmission (v${s.version})` : ""}
                  </p>
                  <div className="mt-2">
                    <FileLink s={s} />
                    {s.note && <span className="ml-2 text-xs text-muted">Note: {s.note}</span>}
                  </div>
                  <form action={reviewSubmission} className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
                    <KeepDraft id={`review-${s.id}`} />
                    <input type="hidden" name="submission_id" value={s.id} />
                    <input type="hidden" name="placement_id" value={s.placement_id} />
                    <input type="hidden" name="back" value="/coordinator/requirements" />
                    <Input aria-label="Remarks" name="remarks" placeholder="Remarks (required when returning)" maxLength={1000} />
                    <div className="flex gap-2">
                      <Button name="decision" value="approved" variant="success">
                        Approve
                      </Button>
                      <Button name="decision" value="rejected" variant="danger">
                        Return
                      </Button>
                    </div>
                  </form>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </>
  );
}
