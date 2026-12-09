// The final-grade rules shared by the student page and the class grade sheet (owner decision C2,
// 2026-11-16: no new or changed grade while a required document is missing; clearing is allowed). Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
const { decideGrade, MAX_GRADE } = await import("../lib/grade-rules.ts");

const base = { current: { grade: null, notes: null }, missing: [] as string[], canEncode: true };

test("a new grade with every document approved is set and is new", () => {
  assert.deepEqual(decideGrade({ ...base, next: { grade: " 1.75 ", notes: null } }), { kind: "set", grade: "1.75", notes: null, isNewGrade: true });
});

test("the lock refuses a new grade, and a changed one, while documents are missing", () => {
  const missing = ["Training Plan"];
  const fresh = decideGrade({ ...base, missing, next: { grade: "P", notes: null } });
  assert.equal(fresh.kind === "refused" && fresh.reason, "locked");
  const changed = decideGrade({ ...base, missing, current: { grade: "P", notes: null }, next: { grade: "F", notes: null } });
  assert.equal(changed.kind === "refused" && changed.reason, "locked");
  assert.match(fresh.kind === "refused" ? fresh.message : "", /Still missing: Training Plan/);
});

test("clearing a grade is allowed while locked; an unchanged grade is not touched", () => {
  const missing = ["Training Plan"];
  assert.deepEqual(decideGrade({ ...base, missing, current: { grade: "P", notes: null }, next: { grade: "", notes: null } }), { kind: "clear", hadGrade: true });
  assert.deepEqual(decideGrade({ ...base, missing, current: { grade: "P", notes: null }, next: { grade: "P", notes: null } }), { kind: "unchanged" });
});

test("notes on an empty grade clear nothing the student was told about (C7: no 'removed' notice)", () => {
  assert.deepEqual(decideGrade({ ...base, current: { grade: null, notes: "old" }, next: { grade: "", notes: "" } }), { kind: "clear", hadGrade: false });
});

test("over the length cap is refused, at the cap is fine", () => {
  const long = decideGrade({ ...base, next: { grade: "x".repeat(MAX_GRADE + 1), notes: null } });
  assert.equal(long.kind === "refused" && long.reason, "too_long");
  assert.equal(decideGrade({ ...base, next: { grade: "x".repeat(MAX_GRADE), notes: null } }).kind, "set");
});

test("only a coordinator encodes; an admin's change is refused, after the lock check", () => {
  const admin = decideGrade({ ...base, canEncode: false, next: { grade: "P", notes: null } });
  assert.equal(admin.kind === "refused" && admin.reason, "not_coordinator");
  const lockedAdmin = decideGrade({ ...base, canEncode: false, missing: ["X"], next: { grade: "P", notes: null } });
  assert.equal(lockedAdmin.kind === "refused" && lockedAdmin.reason, "locked");
});

test("changing only the notes re-saves the grade but is not a new grade", () => {
  assert.deepEqual(decideGrade({ ...base, current: { grade: "P", notes: null }, next: { grade: "P", notes: "late form" } }), {
    kind: "set",
    grade: "P",
    notes: "late form",
    isNewGrade: false,
  });
});
