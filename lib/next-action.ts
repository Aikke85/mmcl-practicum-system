import type { Phase } from "@/lib/types";

/*
 * The student's "what to do next" line on the dashboard (design "A", aike 2026-11-16).
 * Kept free of React and the database so it can be unit tested (tests/next-action.test.ts).
 */

/** `link` replaces the default "See requirements" button when the step is done on another page. */
export type NextAction = { heading: string; why: string; link?: { href: string; label: string } };

// Steps the student moves forward on a page other than Requirements (student review F1, 2026-12-13).
const STEP_LINKS: Record<string, { href: string; label: string }> = {
  hours_completed: { href: "/student/reports", label: "Open Time & Journal" },
  weekly_reports: { href: "/student/reports", label: "Open Time & Journal" },
  host_evaluated: { href: "/student/evaluation", label: "Rate your company" },
  endorsement_issued: { href: "/student/endorsements", label: "Open Endorsements" },
  acceptance_confirmed: { href: "/student/endorsements", label: "Open Endorsements" },
};

type StepLike = { phase: Phase; title: string; responsible: string | null; auto_key: string | null; done: boolean };
type RequirementLike = { requirement: { title: string; phase?: Phase }; latest: { status: string } | null };
export type NextActionInput = {
  placement: { final_grade: string | null; required_hours: number | null };
  /** Approved hours so far. */
  hours?: number;
  /** The company the student is placed with; null before placement. */
  company?: unknown | null;
  requirements: RequirementLike[];
  steps: StepLike[];
};

/**
 * The one thing the student should do next, from returned documents, open requirements and steps.
 * With the waterfall on (aike 2026-12-12) only the current phase's documents count, so the line
 * matches the phase the student is in.
 */
export function nextAction(b: NextActionInput, current: Phase | undefined, returned: RequirementLike[], onlyCurrent = false): NextAction {
  if (returned.length === 1) {
    return { heading: `Re-upload your ${returned[0].requirement.title}`, why: "Your coordinator returned it. Fix what the remarks say and upload it again." };
  }
  if (returned.length > 1) {
    return { heading: `Re-upload ${returned.length} returned documents`, why: "Your coordinator returned them. Fix what the remarks say and upload them again." };
  }
  const open = b.requirements.filter((r) => r.latest?.status !== "approved" && (!onlyCurrent || r.requirement.phase === current));
  if (onlyCurrent && open.length === 1 && !open[0].latest) {
    return { heading: `Upload your ${open[0].requirement.title}`, why: "Your coordinator reviews it once you upload it." };
  }
  if (open.length) {
    const waiting = open.filter((r) => r.latest?.status === "pending").length;
    return {
      heading: `Get your ${open.length} remaining document${open.length === 1 ? "" : "s"} approved`,
      // Before placement the final grade is far off, so it is not mentioned (finding F14).
      why: `${onlyCurrent && current && current !== "evaluation" ? "The next phase opens once these are approved." : b.placement.final_grade ? "Upload the rest so your practicum record is complete." : b.company ? "Your final grade unlocks once every requirement is approved." : "Upload each one; your coordinator reviews it."}${waiting ? ` ${waiting} ${waiting === 1 ? "is" : "are"} already waiting for review.` : ""}`,
    };
  }
  // The current stage's open step first, then an open step left in any other stage
  // (a finished student can still have "Required hours are reached" open in an earlier stage).
  const step = b.steps.find((s) => s.phase === current && !s.done) ?? b.steps.find((s) => !s.done);
  if (step?.auto_key === "hours_completed" && b.placement.required_hours === null) {
    // Required hours are a program setting that may not be confirmed yet (matrix T-1b): never guess a number.
    return { heading: "Required hours not set for your program yet", why: "Your approved hours keep counting. The step completes once the school sets the required hours." };
  }
  // Student review F1 (2026-12-13): the bare step title ("Required hours completed") read as already done at
  // 278 of 480 hours, and "This is ticked by: Student." was wrong for steps the system ticks itself.
  if (step?.auto_key === "hours_completed") {
    const req = b.placement.required_hours!;
    const hours = b.hours ?? 0;
    return {
      heading: "Keep logging your hours",
      why: `${hours % 1 ? hours.toFixed(1) : hours} of ${req} hours approved. This step ticks itself when you reach ${req}.`,
      link: STEP_LINKS.hours_completed,
    };
  }
  if (step) {
    const who = step.responsible ? `Who does it: ${step.responsible}. ` : "";
    const tick = step.auto_key ? "It ticks itself once it's done." : "Your coordinator ticks it off once it's done.";
    return { heading: `Next: ${step.title}`, why: who + tick, link: step.auto_key ? STEP_LINKS[step.auto_key] : undefined };
  }
  return { heading: "Every step is done", why: b.placement.final_grade ? "Your practicum is complete." : "Your coordinator will encode your final grade." };
}
