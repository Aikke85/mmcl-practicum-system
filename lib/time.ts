// Dates for people in the Philippines. Vercel servers run on UTC, so "today"
// and every displayed time must be worked out in Asia/Manila explicitly.

export const TIME_ZONE = "Asia/Manila";

/** Today's date in Manila as YYYY-MM-DD. */
export function todayManila(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** The Monday of the week that contains a YYYY-MM-DD date. */
export function mondayOf(isoDate: string) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

/** A YYYY-MM-DD date shifted by a number of days. */
export function addDays(isoDate: string, days: number) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
