// Waterfall order of the phases (walkthrough with aike, 2026-12-12): a student does not start a phase
// until every step of the phase before it is done, while the program's Phase lock is on. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
const { blockersText, openBefore, statusBlockers, stepLocks, waterfallPhase } = await import("../lib/phases.ts");

type S = { phase: "pre" | "deployment" | "monitoring" | "evaluation"; title: string; done: boolean };
// Gian on 2026-12-12: deployed with 4 pre-practicum steps open, and records already ticking
// two Monitoring steps and three Evaluation steps.
const gian: S[] = [
  { phase: "pre", title: "Guidance office (CGC) clearance", done: false },
  { phase: "pre", title: "Clinic (medical) clearance", done: false },
  { phase: "pre", title: "Endorsement issued", done: true },
  { phase: "deployment", title: "Faculty adviser assigned", done: true },
  { phase: "deployment", title: "Training Plan", done: false },
  { phase: "monitoring", title: "Weekly reports", done: true },
  { phase: "monitoring", title: "Hours completed", done: false },
  { phase: "evaluation", title: "Final grade", done: false },
];
const label = (p: string) => ({ pre: "Pre-practicum", deployment: "Deployment", monitoring: "Monitoring", evaluation: "Evaluation and completion" })[p]!;

test("the student is in the first phase with an open step", () => {
  assert.equal(waterfallPhase(gian), "pre");
  const preDone = gian.map((s) => (s.phase === "pre" ? { ...s, done: true } : s));
  assert.equal(waterfallPhase(preDone), "deployment");
  assert.equal(waterfallPhase(gian.map((s) => ({ ...s, done: true }))), "evaluation");
});

test("every phase after the first open one is locked, even if records already tick its steps", () => {
  const locks = stepLocks(gian, true);
  assert.equal(locks.has("pre"), false);
  assert.equal(locks.get("deployment"), "pre");
  assert.equal(locks.get("monitoring"), "pre");
  assert.equal(locks.get("evaluation"), "pre");
});

test("with the Phase lock off nothing is locked", () => {
  assert.equal(stepLocks(gian, false).size, 0);
  assert.equal(statusBlockers(gian, "deployed", false), null);
});

test("Deployed waits for pre-practicum; Completed waits for every phase before Evaluation", () => {
  assert.deepEqual(statusBlockers(gian, "deployed", true)?.map((s) => s.title), ["Guidance office (CGC) clearance", "Clinic (medical) clearance"]);
  const preDone = gian.map((s) => (s.phase === "pre" ? { ...s, done: true } : s));
  assert.equal(statusBlockers(preDone, "deployed", true), null);
  assert.deepEqual(statusBlockers(preDone, "completed", true)?.map((s) => s.title), ["Training Plan", "Hours completed"]);
});

test("statuses that start no phase are never blocked", () => {
  for (const status of ["pending", "endorsed", "not_completed", "withdrawn"] as const) assert.equal(statusBlockers(gian, status, true), null);
});

test("the message names the earliest unfinished phase and its steps", () => {
  assert.equal(blockersText(openBefore(gian, "evaluation"), label), "Finish Pre-practicum first: Guidance office (CGC) clearance, Clinic (medical) clearance.");
  const many = ["A", "B", "C", "D", "E"].map((t) => ({ phase: "pre" as const, title: t, done: false }));
  assert.equal(blockersText(many, label), "Finish Pre-practicum first: A, B, C and 2 more.");
});
