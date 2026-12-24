import { test } from "node:test";
import assert from "node:assert/strict";
import { canTakeAssessment, retakeReasonProblem } from "../lib/assessment-rules.ts";

test("ASM-5: the first take is open", () => {
  assert.equal(canTakeAssessment({ latest: "none", openRetake: false }), true);
});

test("ASM-5: after one take it is closed until the coordinator reopens it", () => {
  assert.equal(canTakeAssessment({ latest: "ok", openRetake: false }), false);
  assert.equal(canTakeAssessment({ latest: "ok", openRetake: true }), true);
});

test("ASM-5: a result that fails its integrity check can be taken again", () => {
  assert.equal(canTakeAssessment({ latest: "tampered", openRetake: false }), true);
});

test("ASM-5: a reopen needs a reason of 3 to 300 characters", () => {
  assert.ok(retakeReasonProblem(""));
  assert.ok(retakeReasonProblem("  a "));
  assert.equal(retakeReasonProblem("The internet dropped halfway."), null);
  assert.ok(retakeReasonProblem("x".repeat(301)));
});
