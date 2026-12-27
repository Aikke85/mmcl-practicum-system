// OSPGE hand walk 2026-12-10, findings O1, O2, O3 and O5 (docs/changes/2026-12-10-ospge-hand-walk.md).
// Synthetic data only. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
const { nameTaken, coordinateProblem, slotsProblem, closedByDate } = await import("../lib/company-rules.ts");

const companies = [
  { id: "a", name: "NorthPeak Software Solutions" },
  { id: "b", name: "Bayside Cloud Works" },
];

test("O1: a company name already in use is refused, whatever the case and spacing", () => {
  assert.equal(nameTaken("northpeak  software solutions ", companies), true);
  assert.equal(nameTaken("NorthPeak Software", companies), false);
});

test("O1: saving a company under its own name is not a clash; renaming onto another is", () => {
  assert.equal(nameTaken("NorthPeak Software Solutions", companies, "a"), false);
  assert.equal(nameTaken("Bayside Cloud Works", companies, "a"), true);
});

test("O2: coordinates need both numbers, inside the real ranges", () => {
  assert.equal(coordinateProblem(null, null), null);
  assert.equal(coordinateProblem(14.3122, 121.1114), null);
  assert.match(coordinateProblem(14.3, null) ?? "", /both/);
  assert.match(coordinateProblem(null, 121) ?? "", /both/);
  assert.match(coordinateProblem(200, 121) ?? "", /Latitude/);
  assert.match(coordinateProblem(14, -181) ?? "", /Longitude/);
});

test("O3: slots are blank or a whole number, 0 or more", () => {
  assert.equal(slotsProblem(null), null);
  assert.equal(slotsProblem(0), null);
  assert.equal(slotsProblem(3), null);
  assert.ok(slotsProblem(-2));
  assert.ok(slotsProblem(2.5));
});

test("O5: a posting is hidden from students only after its closing date", () => {
  assert.equal(closedByDate(null, "2026-12-10"), false);
  assert.equal(closedByDate("2026-12-10", "2026-12-10"), false);
  assert.equal(closedByDate("2026-12-09", "2026-12-10"), true);
});
