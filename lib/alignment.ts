/** One company's (or posting's) fit for a skill profile. No imports, so it can be unit tested on its own. */
export type Alignment = {
  match: number | null; // percent of the documented minimums met, null when the company documents none
  meetsAll: boolean;
  gaps: { cluster: string; required: number; actual: number }[];
  // The student's average level (out of 5, as a percent) in the clusters this company asks for.
  // It separates companies the student fully meets, which would otherwise all show 100%.
  strength: number | null;
};

/**
 * Rule-based, non-AI alignment: for every cluster a company documents, the
 * student's level is compared with the required minimum. The match is the
 * average of min(actual / required, 1).
 */
export function alignment(scores: Record<string, number>, requirements: Record<string, number> | null | undefined): Alignment {
  const entries = Object.entries(requirements ?? {}).filter(([, v]) => Number(v) > 0);
  if (!entries.length) return { match: null, meetsAll: false, gaps: [], strength: null };
  const gaps: Alignment["gaps"] = [];
  let total = 0;
  let levels = 0;
  for (const [cluster, required] of entries) {
    const actual = scores[cluster] ?? 0;
    total += Math.min(actual / Number(required), 1);
    levels += Math.min(actual, 5);
    if (actual < Number(required)) gaps.push({ cluster, required: Number(required), actual });
  }
  return {
    match: Math.round((total / entries.length) * 100),
    meetsAll: gaps.length === 0,
    gaps,
    strength: Math.round((levels / entries.length / 5) * 100),
  };
}

/** Sort order: fully met first, then higher match, then the student's strength in what the company needs. */
export function compareFit(a: Alignment, b: Alignment) {
  return Number(b.meetsAll) - Number(a.meetsAll) || (b.match ?? -1) - (a.match ?? -1) || (b.strength ?? -1) - (a.strength ?? -1);
}
