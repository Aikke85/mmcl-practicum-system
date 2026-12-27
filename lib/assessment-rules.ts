// ASM-5 (aike, 2026-12-13): a student takes the skill assessment once. A retake opens only when the
// coordinator reopens it for an unforeseen problem; a result that fails its integrity check can always
// be taken again, since it can't be used.

export type TakeState = { latest: "none" | "ok" | "tampered"; openRetake: boolean };

export function canTakeAssessment({ latest, openRetake }: TakeState): boolean {
  return latest !== "ok" || openRetake;
}

/** What the coordinator types when reopening; null when it is fine. Same limit as the form (300). */
export function retakeReasonProblem(reason: string): string | null {
  const r = reason.trim();
  if (r.length < 3) return "Say why the student may take it again (for example: the internet dropped).";
  if (r.length > 300) return "The reason must be 300 characters or fewer.";
  return null;
}
