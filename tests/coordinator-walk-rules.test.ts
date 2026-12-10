// Coordinator walk 2026-12-11, findings C1 to C5 (docs/changes/2026-12-11-coordinator-walk.md).
// Synthetic data only. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
const { tooLongProblem, isCalendarDate, isDateTimeLocal, emailProblem } = await import("../lib/settings-rules.ts");

test("C1: an address without @ or a dot gets a plain message", () => {
  assert.equal(emailProblem("2099test.someone@live.mcl.edu.ph"), null);
  assert.match(emailProblem("not-an-email") ?? "", /Enter an email address/);
  assert.match(emailProblem("a@b") ?? "", /Enter an email address/);
  assert.match(emailProblem("a b@live.mcl.edu.ph") ?? "", /Enter an email address/);
});

test("C2, C4, C5: the first field over its limit is named, with the limit", () => {
  assert.equal(tooLongProblem([["Full name", "N".repeat(150), 150], ["Remarks", null, 1000]]), null);
  assert.equal(tooLongProblem([["Full name", "N".repeat(151), 150]]), "Full name must be 150 characters or fewer.");
  assert.equal(tooLongProblem([["Title", "ok", 150], ["Message", "b".repeat(2001), 2000]]), "Message must be 2,000 characters or fewer.");
});

test("C3: start and end dates and the presentation time must be real", () => {
  assert.equal(isCalendarDate("2026-12-01"), true);
  assert.equal(isCalendarDate("2026-02-31"), false);
  assert.equal(isCalendarDate("next week"), false);
  assert.equal(isDateTimeLocal("2026-12-05T10:00"), true);
  assert.equal(isDateTimeLocal("2026-13-45T10:00"), false);
  assert.equal(isDateTimeLocal("2026-12-05T24:00"), false);
  assert.equal(isDateTimeLocal("tomorrow"), false);
});
