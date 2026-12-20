// Dates for people in the Philippines. Vercel servers run on UTC, so "today"
// and every displayed time must be worked out in Asia/Manila explicitly.

export const TIME_ZONE = "Asia/Manila";

/** Today's date in Manila as YYYY-MM-DD. */
export function todayManila(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** The mandatory lunch break, in hours, taken off every logged day. */
export const LUNCH_HOURS = 1;

/**
 * Hours worked from time in and time out ("HH:MM"), rounded to 2 decimals.
 * Owner decision 2026-11-16 (aike): the 1-hour lunch break is mandatory and is
 * always deducted, also on half and partial days, so it can't be shortened to gain
 * hours: 09:00 to 18:00 = 8 h, 09:00 to 15:00 = 5 h, 08:00 to 12:00 = 3 h.
 * Never below 0; the save refuses a day of 1 hour or less.
 */
export function dtrHours(timeIn: string, timeOut: string) {
  const [h1, m1] = timeIn.split(":").map(Number);
  const [h2, m2] = timeOut.split(":").map(Number);
  const span = (h2 * 60 + m2 - (h1 * 60 + m1)) / 60;
  return Math.round(Math.max(0, span - LUNCH_HOURS) * 100) / 100;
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

// ---- Showing dates and times to people. The only place the app formats them (style guide §8).

/** A plain YYYY-MM-DD is a calendar date: pin it to Manila midnight so it never shifts a day. */
function toDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00+08:00`) : new Date(value);
}

/** "Sep 21, 2026". Accepts a YYYY-MM-DD date or a timestamp; "—" when empty. */
export function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  return toDate(value).toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric", timeZone: TIME_ZONE });
}

/**
 * The end of a Memorandum of Agreement. An agreement in force (or one that has run out) with no
 * expiry date lasts until either side ends it; one not yet in force simply has no date yet.
 */
export function agreementEnd(expiry: string | null | undefined, status: string) {
  if (expiry) return formatDate(expiry);
  if (status === "active" || status === "expired") return "Upon termination";
  return status === "pending" ? "Not set" : "—";
}

/** "Sep 21, 2026, 3:33 PM" in Manila time; "—" when empty. */
export function formatDateTime(value: string | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short", timeZone: TIME_ZONE });
}

/** "Mon, Sep 21" for day lists. */
export function formatDay(isoDate: string) {
  return toDate(isoDate).toLocaleDateString("en-PH", { weekday: "short", month: "short", day: "numeric", timeZone: TIME_ZONE });
}
