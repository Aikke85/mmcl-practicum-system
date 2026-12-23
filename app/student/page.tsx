import { Empty, Flash } from "@/components/ui/Form";
import { PHASES } from "@/lib/constants";
import { stepLocks, waterfallPhase } from "@/lib/phases";
import { getStudentBundle } from "@/lib/student";
import { NowBlock, PracticumSteps, ReturnedStrip, nextAction } from "@/components/practicum/StudentHome";
import type { PageProps } from "@/lib/flash";
import type { Phase, PlacementStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

/** The earliest phase a placement status points to. Statuses are set by hand by the coordinator. */
const STATUS_PHASE: Partial<Record<PlacementStatus, Phase>> = {
  pending: "pre",
  endorsed: "pre",
  deployed: "deployment",
  completed: "evaluation",
  not_completed: "evaluation",
};

export default async function StudentDashboard(props: PageProps) {
  const searchParams = await props.searchParams;
  const { bundle } = await getStudentBundle();

  const testBanner = (
    <p className="mb-3 rounded-lg border border-action/30 bg-action/5 px-3 py-1.5 text-xs font-medium text-action">
      Deployment test active — Antigravity connected (reversible)
    </p>
  );

  if (!bundle) {
    return (
      <>
        {testBanner}
        <Empty>No practicum term is open yet. Your coordinator will set one up.</Empty>
      </>
    );
  }

  const showAllSteps = searchParams.steps === "all";
  const returned = bundle.requirements.filter((r) => r.latest?.status === "rejected");
  // Waterfall (aike 2026-12-12): with the program's Phase lock on, the student is in the first
  // phase that still has open steps, and later phases have not started.
  const waterfall = bundle.program?.phase_lock ?? false;
  let current: Phase | undefined;
  if (waterfall) {
    current = waterfallPhase(bundle.steps);
  } else {
    // Lock off: the phase follows the placement status the coordinator sets (option 2, aike 2026-11-16).
    const used = PHASES.filter((p) => bundle.steps.some((s) => s.phase === p));
    const statusFloor = STATUS_PHASE[bundle.placement.status] ?? "pre";
    const fromStatus = used.slice(Math.max(0, used.findIndex((p) => PHASES.indexOf(p) >= PHASES.indexOf(statusFloor))));
    current = fromStatus.find((p) => bundle.steps.some((s) => s.phase === p && !s.done)) ?? fromStatus.at(-1) ?? used.at(-1);
  }
  const doc = new Map(bundle.requirements.filter((r) => r.latest).map((r) => [r.requirement.id, { status: r.latest!.status, remarks: r.latest!.review_remarks }]));
  const locks = stepLocks(bundle.steps, waterfall);
  const uploadsOpen = bundle.requirements.some((r) => r.latest?.status !== "approved" && r.latest?.status !== "pending" && !locks.has(r.requirement.phase));

  return (
    <>
      {testBanner}
      <Flash searchParams={searchParams} />
      <NowBlock b={bundle} current={current} action={nextAction(bundle, current, returned, waterfall)} uploadsOpen={uploadsOpen} />
      <ReturnedStrip items={returned} />

      {/* Notices moved to the bell's pop-up (walkthrough with aike, 2026-12-12), so this takes the full width. */}
      <section aria-labelledby="your-practicum">
        <h2 id="your-practicum" className="mb-4 text-lg font-bold text-ink">
          Your practicum
        </h2>
        <PracticumSteps steps={bundle.steps} current={current} doc={doc} showAll={showAllSteps} locks={locks} hours={{ approved: bundle.hours, required: bundle.placement.required_hours }} />
      </section>
    </>
  );
}
