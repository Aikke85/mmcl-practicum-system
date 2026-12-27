/**
 * Which checklist steps a coordinator may tick by hand.
 *
 * A step with a file is a document: it is done only when the student's upload is approved.
 * A step with an automatic rule (auto_key) follows the records. Only the rest are manual.
 * Ticking a document step used to save an "approved" document with no file, which unlocked
 * the final grade and stopped the student from uploading (bug B1, 2026-11-16).
 */
export function isManualStep(step: { requires_file: boolean; auto_key: string | null | undefined }) {
  return !step.requires_file && !step.auto_key;
}
