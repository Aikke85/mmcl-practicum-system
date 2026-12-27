import type { Phase, PlacementStatus } from "@/lib/types";

/*
 * Waterfall order of the practicum phases (aike, 2026-12-12, from experience; not in a school
 * document): a student does not start a phase until every step of the phase before it is done.
 * It applies only while the program's "Phase lock" setting is on (Settings > Programs), so a
 * program that works differently can turn it off (CLAUDE.md section 6).
 * Kept free of React and the database so it can be unit tested (tests/phases.test.ts).
 */

/** Same order as PHASES in lib/constants.ts (copied: the unit tests load this file without the @/ alias). */
const PHASES: Phase[] = ["pre", "deployment", "monitoring", "evaluation"];

export type PhaseStep = { phase: Phase; title: string; done: boolean };

/** The phases this checklist uses, in order. */
export function usedPhases(steps: PhaseStep[]): Phase[] {
  return PHASES.filter((p) => steps.some((s) => s.phase === p));
}

/** The phase the student is in: the first one with an open step (the last one once all are done). */
export function waterfallPhase(steps: PhaseStep[]): Phase | undefined {
  const used = usedPhases(steps);
  return used.find((p) => steps.some((s) => s.phase === p && !s.done)) ?? used.at(-1);
}

/** Open steps in the phases before `phase`: what has to be finished first. */
export function openBefore(steps: PhaseStep[], phase: Phase): PhaseStep[] {
  const i = PHASES.indexOf(phase);
  return steps.filter((s) => PHASES.indexOf(s.phase) < i && !s.done);
}

/** For each phase that can't start yet, the earlier phase that still has open steps. */
export function stepLocks(steps: PhaseStep[], enabled: boolean): Map<Phase, Phase> {
  const locks = new Map<Phase, Phase>();
  if (!enabled) return locks;
  let blocking: Phase | null = null;
  for (const phase of PHASES) {
    if (blocking) locks.set(phase, blocking);
    else if (steps.some((s) => s.phase === phase && !s.done)) blocking = phase;
  }
  return locks;
}

/** The phase a placement status starts. Statuses that start no new phase are absent. */
const STATUS_STARTS: Partial<Record<PlacementStatus, Phase>> = {
  deployed: "deployment",
  completed: "evaluation",
};

/**
 * Why a status can't be set yet: the open steps of the earlier phases, or null when it can.
 * The caller checks it only when the status changes, so editing a placement that is already
 * Deployed (set before the lock) still saves.
 */
export function statusBlockers(steps: PhaseStep[], status: PlacementStatus, enabled: boolean): PhaseStep[] | null {
  const starts = STATUS_STARTS[status];
  if (!enabled || !starts) return null;
  const open = openBefore(steps, starts);
  return open.length ? open : null;
}

/** "Finish Pre-practicum first: A, B and 2 more." Names the earliest unfinished phase only. */
export function blockersText(open: PhaseStep[], label: (p: Phase) => string): string {
  const phase = PHASES.find((p) => open.some((s) => s.phase === p))!;
  const first = open.filter((s) => s.phase === phase);
  const names = first.slice(0, 3).map((s) => s.title);
  const more = first.length > 3 ? ` and ${first.length - 3} more` : "";
  return `Finish ${label(phase)} first: ${names.join(", ")}${more}.`;
}
