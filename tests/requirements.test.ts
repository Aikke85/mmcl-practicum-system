// The coordinator's Students sheet counts missing documents with the same rule as the grade lock
// (owner decision C2): a required document counts only when its latest version is approved. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
const { documentProgress, missingRequirements, requirementStates } = await import("../lib/requirements.ts");

const stage = (id: string, over: Record<string, unknown> = {}) =>
  ({ id, program_id: null, phase: "pre", sort: 1, code: id, title: `Doc ${id}`, requires_file: true, active: true, ...over }) as never;
const sub = (stage_id: string, version: number, status: string) => ({ id: `${stage_id}-${version}`, placement_id: "p1", stage_id, version, status }) as never;

const stages = [
  stage("a"),
  stage("b", { sort: 2 }),
  stage("c", { requires_file: false }), // a step to tick, not a document
  stage("d", { program_id: "other" }), // another program's document
  stage("e", { active: false }), // turned off
];

test("only active documents of the student's program count", () => {
  const states = requirementStates(stages, [], "mine");
  assert.deepEqual(states.map((s) => s.requirement.id), ["a", "b"]);
});

test("the latest version decides: v1 approved but v2 returned is missing", () => {
  const states = requirementStates(stages, [sub("a", 1, "approved"), sub("a", 2, "returned"), sub("b", 1, "approved")], "mine");
  assert.deepEqual(missingRequirements(states).map((s) => s.id), ["a"]);
  assert.deepEqual(
    { required: 2, approved: 1, missing: ["a"] },
    (({ required, approved, missing }) => ({ required, approved, missing: missing.map((s) => s.id) }))(documentProgress(states)),
  );
});

test("pending and never uploaded are missing; all approved means none missing", () => {
  assert.equal(documentProgress(requirementStates(stages, [sub("a", 1, "pending")], "mine")).missing.length, 2);
  const done = documentProgress(requirementStates(stages, [sub("a", 1, "approved"), sub("b", 3, "approved")], "mine"));
  assert.deepEqual([done.required, done.approved, done.missing.length], [2, 2, 0]);
});
