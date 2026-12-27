/** One adviser visit as far as the "send next year's students here?" count needs it. */
export type VisitMark = { placement_id: string; visit_date: string | null; created_at: string; endorse_next_batch: "yes" | "no" | "undecided" };

/**
 * The adviser endorsement of one company: one mark per student (placement), taken from the
 * adviser's latest visit to that student. Before CD1 (2026-12-14) every visit in every term
 * counted, so a company with 4 students showed "7 yes". "Undecided" counts as neither.
 */
export function endorsementMarks(placementIds: Iterable<string>, visits: VisitMark[]): { yes: number; no: number } {
  const ids = new Set(placementIds);
  const latest = new Map<string, VisitMark>();
  for (const v of visits) {
    if (!ids.has(v.placement_id)) continue;
    const seen = latest.get(v.placement_id);
    const key = (x: VisitMark) => `${x.visit_date ?? ""}|${x.created_at}`;
    if (!seen || key(v) > key(seen)) latest.set(v.placement_id, v);
  }
  let yes = 0;
  let no = 0;
  for (const v of latest.values()) {
    if (v.endorse_next_batch === "yes") yes++;
    else if (v.endorse_next_batch === "no") no++;
  }
  return { yes, no };
}
