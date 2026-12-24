// A new term skips finished students (DUR-24, docs/system-definition.md). Synthetic data only. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
const { finishedStudentIds, studentsNeedingPlacement } = await import("../lib/term-placements.ts");

test("finishedStudentIds counts only Completed placements", () => {
  const ids = finishedStudentIds([
    { student_id: "s1", status: "completed" },
    { student_id: "s2", status: "not_completed" },
    { student_id: "s3", status: "withdrawn" },
    { student_id: "s4", status: "pending" },
    { student_id: "s5", status: "deployed" },
  ]);
  assert.deepEqual([...ids], ["s1"]);
});

test("finishedStudentIds: one Completed placement among others is enough", () => {
  const ids = finishedStudentIds([
    { student_id: "s1", status: "not_completed" },
    { student_id: "s1", status: "completed" },
  ]);
  assert.equal(ids.has("s1"), true);
});

const st = (student_id: string, user_id = `u-${student_id}`) => ({ student_id, user_id, program_id: "p1" });

test("studentsNeedingPlacement skips finished students", () => {
  const out = studentsNeedingPlacement([st("s1"), st("s2")], {
    active: new Set(["u-s1", "u-s2"]),
    has: new Set(),
    finished: new Set(["s1"]),
  });
  assert.deepEqual(out.map((s) => s.student_id), ["s2"]);
});

test("studentsNeedingPlacement still skips inactive and already-placed students", () => {
  const out = studentsNeedingPlacement([st("s1"), st("s2"), st("s3")], {
    active: new Set(["u-s1", "u-s3"]),
    has: new Set(["s3"]),
    finished: new Set(),
  });
  assert.deepEqual(out.map((s) => s.student_id), ["s1"]);
});
