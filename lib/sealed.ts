// Grades and evaluations as Encrypt-then-MAC tokens (SEC-1, manuscript objective 4).
// Each group of fields is one JSON value, tied to its column and placement: a token copied to another
// student's row, or to another column, fails the check. Used by the app and the data scripts.
import { openFor, sealFor } from "./crypto.ts";
import { INTEGRITY_TEXT } from "./integrity-text.ts";

/** Column (table.column) and what it holds. */
type Sealed = {
  "final_grade.grade_enc": { grade: string | null; notes: string | null };
  "placement.presentation_enc": { score: number | null; comments: string | null };
  "placement.adviser_eval_enc": { result: "P" | "F" | "C"; notes: string | null };
  "performance_evaluation.result_enc": { ratings: Record<string, number | null>; score: number; remarks: string | null };
};
export type SealedColumn = keyof Sealed;

/** `failed`: the stored value was changed, moved from another record, or the key is wrong. Never treat it as empty. */
export type Opened<T> = { value: T | null; failed: boolean };

export const INTEGRITY_REFUSAL =
  "Integrity check failed: the saved record was changed outside the system. Nothing was saved. Ask the administrator to restore it from a backup first.";

export function sealRecord<C extends SealedColumn>(column: C, placementId: string, value: Sealed[C]): string {
  return sealFor(`${column}:${placementId}`, JSON.stringify(value));
}

/** Opens a stored token. With no token, returns the old plain columns (rows not converted yet). */
export function openRecord<C extends SealedColumn>(
  column: C,
  placementId: string,
  token: string | null | undefined,
  plain: Sealed[C] | null = null,
): Opened<Sealed[C]> {
  if (token === null || token === undefined) return { value: plain, failed: false };
  try {
    return { value: JSON.parse(openFor(`${column}:${placementId}`, token)) as Sealed[C], failed: false };
  } catch {
    return { value: null, failed: true };
  }
}

// ---------------------------------------------------------------- audit log values

const auditContext = (action: string, entityId: string | null | undefined) => `audit_log.details:${action}:${entityId ?? ""}`;

/** Values that must not be readable in the audit_log table. The Audit log page opens them for staff. */
export function sealAuditValues(action: string, entityId: string | null | undefined, values: Record<string, unknown>): string {
  return sealFor(auditContext(action, entityId), JSON.stringify(values));
}

/** An audit row's details with its sealed values opened. Rows without sealed values come back unchanged. */
export function openAuditDetails(action: string, entityId: string | null | undefined, details: unknown): unknown {
  if (!details || typeof details !== "object" || !("sealed" in details)) return details;
  const { sealed, ...rest } = details as Record<string, unknown>;
  try {
    return { ...(JSON.parse(openFor(auditContext(action, entityId), String(sealed))) as Record<string, unknown>), ...rest };
  } catch {
    return { ...rest, values: INTEGRITY_TEXT };
  }
}
