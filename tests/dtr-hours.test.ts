// DTR hours: the 1-hour lunch break is mandatory and is deducted from every day,
// half and partial days too (owner decision 2026-11-16). Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
const { dtrHours } = await import("../lib/time.ts");

test("9:00 to 18:00 is 8 hours", () => assert.equal(dtrHours("09:00", "18:00"), 8));
test("9:00 to 15:00 (partial day) is 5 hours", () => assert.equal(dtrHours("09:00", "15:00"), 5));
test("8:00 to 12:00 (half day) is 3 hours", () => assert.equal(dtrHours("08:00", "12:00"), 3));
test("8:00 to 17:00 is 8 hours", () => assert.equal(dtrHours("08:00", "17:00"), 8));
test("8:00 to 16:30 is 7.5 hours", () => assert.equal(dtrHours("08:00", "16:30"), 7.5));
test("a day of 1 hour or less never goes below 0", () => {
  assert.equal(dtrHours("08:00", "09:00"), 0);
  assert.equal(dtrHours("08:00", "08:30"), 0);
});
