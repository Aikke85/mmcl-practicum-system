// Pre-practicum helpers with no database (package 3: PRE-1, PRE-8), so they can be unit tested.

/**
 * PRE-1 filter: "yes" = marked qualified, "no" = not yet, anything else = everyone.
 * The mark blocks nothing (system-definition §5): it is only shown and filtered on.
 */
export function matchesQualified(row: { qualified_at: string | null }, qualified: string | undefined): boolean {
  if (qualified === "yes") return Boolean(row.qualified_at);
  if (qualified === "no") return !row.qualified_at;
  return true;
}

/** The bulk "Mark qualified" / "Undo qualified" choice, or null when it is neither (refused). */
export function parseQualifiedChoice(value: string | null | undefined): boolean | null {
  if (value === "1") return true;
  if (value === "0") return false;
  return null;
}

type EndorsementLike = { id: string; placement_id: string; status: string; created_at: string; answered_at: string | null };

/** What happened after the company said no: placed elsewhere, a new request open, or nothing yet. */
export type NotAcceptedNext = "placed" | "new_request" | "nothing_yet";

export const NOT_ACCEPTED_NEXT_LABEL: Record<NotAcceptedNext, string> = {
  placed: "Placed with another company",
  new_request: "New request open",
  nothing_yet: "No new request yet",
};

/**
 * PRE-8: one row per "not accepted" answer, with what happened next for that student.
 * A later request counts as "new" when it was made after this one and is still open (requested or issued);
 * "placed" when any endorsement of the student was accepted or the placement has a company.
 * Students with nothing yet come first (they need the coordinator), then the newest answers.
 */
export function notAcceptedRows<E extends EndorsementLike>(endorsements: E[], hasCompany: (placementId: string) => boolean) {
  const rows = endorsements
    .filter((e) => e.status === "not_accepted")
    .map((e) => {
      const mine = endorsements.filter((o) => o.placement_id === e.placement_id && o.id !== e.id);
      const next: NotAcceptedNext =
        hasCompany(e.placement_id) || mine.some((o) => o.status === "accepted")
          ? "placed"
          : mine.some((o) => (o.status === "requested" || o.status === "issued") && o.created_at > e.created_at)
            ? "new_request"
            : "nothing_yet";
      return { endorsement: e, next };
    });
  const when = (e: E) => e.answered_at ?? e.created_at;
  return rows.sort((a, b) => Number(b.next === "nothing_yet") - Number(a.next === "nothing_yet") || when(b.endorsement).localeCompare(when(a.endorsement)));
}
