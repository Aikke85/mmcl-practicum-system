// Who a notice goes to, as pure rules (no database), so they can be unit tested.

/**
 * A notice about one program's student (endorsement request and outcome, uploads, evaluations, acceptance):
 * the program's coordinators only (aike, 2026-12-14: the admin covers every
 * program and would get every notice in the school). A program with no coordinator falls back to the
 * admins, so a notice never reaches nobody. Each person once.
 */
export function requestReceivers(coordinatorIds: string[], adminIds: string[]): string[] {
  return [...new Set(coordinatorIds.length ? coordinatorIds : adminIds)];
}
