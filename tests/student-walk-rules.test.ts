// Student hand walk 2026-12-11, findings S3 to S5 (docs/changes/2026-12-11-student-walk.md).
// Synthetic data only. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
const { dtrSchema, journalSchema, isRealDate } = await import("../lib/schemas.ts");
const { mondayOf, addDays } = await import("../lib/time.ts");

test("S4: a date that matches the pattern but is not a day is refused with a plain message", () => {
  assert.equal(isRealDate("2026-12-01"), true);
  assert.equal(isRealDate("2028-02-29"), true);
  assert.equal(isRealDate("2026-02-31"), false);
  assert.equal(isRealDate("2026-13-01"), false);
  const dtr = dtrSchema.safeParse({ date: "2026-02-31", time_in: "08:00", time_out: "17:00" });
  assert.equal(dtr.success, false);
  assert.match(dtr.error!.issues[0].message, /real date/);
  const journal = journalSchema.safeParse({ week_date: "2026-02-31", content: "Twenty characters or more of work." });
  assert.equal(journal.success, false);
  assert.match(journal.error!.issues[0].message, /real date/);
});

test("S5: any day of a week counts as that week's Monday", () => {
  assert.equal(mondayOf("2026-12-02"), "2026-11-30"); // Wednesday
  assert.equal(mondayOf("2026-12-07"), "2026-12-07"); // Monday stays
  assert.equal(mondayOf("2026-12-13"), "2026-12-07"); // Sunday belongs to the week before
});

test("S3: a week counts when it overlaps the training start", () => {
  const start = "2026-12-01"; // a Tuesday
  const endsBefore = (week: string) => addDays(mondayOf(week), 6) < start;
  assert.equal(endsBefore("2026-11-16"), true); // whole week before the start: refused
  assert.equal(endsBefore("2026-11-30"), false); // the start week: allowed
});
