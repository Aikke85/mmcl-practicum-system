// Admin hand walk 2026-12-10, findings Ad1 to Ad5 (docs/changes/2026-12-10-admin-hand-walk.md).
// Synthetic data only. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
const { taken, wholeNumberProblem, termDatesProblem } = await import("../lib/settings-rules.ts");

const departments = [
  { id: "a", value: "CCIS" },
  { id: "b", value: "CAS" },
];

test("Ad1, Ad2: a code already in use is refused, whatever the case and spacing", () => {
  assert.equal(taken(" ccis ", departments), true);
  assert.equal(taken("CCISX", departments), false);
});

test("Ad1: saving a row under its own code is not a clash; renaming onto another is", () => {
  assert.equal(taken("CCIS", departments, "a"), false);
  assert.equal(taken("cas", departments, "a"), true);
});

test("Ad5: term names compare without case", () => {
  assert.equal(taken("ay 2026-2027 term 1", [{ id: "t", value: "AY 2026-2027 Term 1" }]), true);
});

test("Ad3, Ad4: numbers must be whole and inside the range; blank only where allowed", () => {
  assert.equal(wholeNumberProblem(null, "Required hours", 0, 10000), null);
  assert.equal(wholeNumberProblem(486, "Required hours", 0, 10000), null);
  assert.equal(wholeNumberProblem(0, "Required hours", 0, 10000), null);
  assert.match(wholeNumberProblem(-5, "Required hours", 0, 10000) ?? "", /whole number from 0 to 10000/);
  assert.ok(wholeNumberProblem(12.5, "Required hours", 0, 10000));
  assert.ok(wholeNumberProblem(99999999999, "Required hours", 0, 10000));
  assert.ok(wholeNumberProblem(0, "Max open endorsement requests", 1, 50, false));
  assert.ok(wholeNumberProblem(-2, "Max open endorsement requests", 1, 50, false));
  assert.match(wholeNumberProblem(null, "Order", 0, 9999, false) ?? "", /required/);
});

test("Ad3: a term may not end before it starts", () => {
  assert.equal(termDatesProblem(null, null), null);
  assert.equal(termDatesProblem("2099-01-01", null), null);
  assert.equal(termDatesProblem("2099-01-01", "2099-01-01"), null);
  assert.ok(termDatesProblem("2099-06-01", "2099-01-01"));
});
