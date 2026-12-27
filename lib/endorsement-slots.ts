// Walk Student 7, finding F1 (2026-12-14): a student at the open-request limit saw the whole form greyed
// out first and nothing said how to free a slot. This message replaces the form and names only the ways
// that apply to them. Pure, so it can be unit tested.

export function slotsFullMessage({ requested, issued, limit }: { requested: number; issued: number; limit: number }): string | null {
  if (requested + issued < limit) return null;
  const ways = [
    requested > 0 ? "withdraw a request that is still waiting" : null,
    issued > 0 ? 'answer "Did the company accept you?" on a letter you were given' : null,
  ].filter(Boolean);
  const head = `You have ${limit} open request${limit === 1 ? "" : "s"}, the most allowed at a time.`;
  return ways.length ? `${head} To ask for another, ${ways.join(", or ")}.` : head;
}
