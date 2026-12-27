// F4 (defense walkthrough 2026-12-08): a finished BSIT student saw "Every step is done" next to
// "23 of 24 steps done", because the open step ("Required hours are reached") sits in an earlier stage and
// BSIT has no required hours yet (pending rule, matrix T-1b). Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
const { nextAction } = await import("../lib/next-action.ts");

const step = (phase: "pre" | "deployment" | "monitoring" | "evaluation", title: string, done: boolean, auto_key: string | null = null) => ({ phase, title, done, auto_key, responsible: null });
const bundle = (required_hours: number | null, steps: ReturnType<typeof step>[]) => ({
  placement: { final_grade: null, required_hours },
  requirements: [{ requirement: { title: "Resume" }, latest: { status: "approved" } }],
  steps,
});

test("an open hours step with no required hours says the hours are not set, not 'every step is done'", () => {
  const b = bundle(null, [step("monitoring", "Required hours are reached", false, "hours_completed"), step("evaluation", "Presentation", true)]);
  const a = nextAction(b, "evaluation", []);
  assert.equal(a.heading, "Required hours not set for your program yet");
});

test("an open step in an earlier stage is shown when the current stage is done", () => {
  const b = bundle(480, [step("monitoring", "Required hours are reached", false, "hours_completed"), step("evaluation", "Presentation", true)]);
  assert.equal(nextAction(b, "evaluation", []).heading, "Keep logging your hours");
});

// Student review F1 (2026-12-13): "Required hours completed" at 278 of 480 hours read as already done.
test("an open hours step says to keep logging, with the count, and links to Time & Journal", () => {
  const b = { ...bundle(480, [step("monitoring", "Required hours completed", false, "hours_completed")]), hours: 278 };
  const a = nextAction(b, "monitoring", []);
  assert.equal(a.heading, "Keep logging your hours");
  assert.equal(a.why, "278 of 480 hours approved. This step ticks itself when you reach 480.");
  assert.equal(a.link?.href, "/student/reports");
});

test("a manual step says the coordinator ticks it; an automatic one says it ticks itself", () => {
  assert.equal(nextAction(bundle(480, [step("evaluation", "Presentation", false)]), "evaluation", []).why, "Your coordinator ticks it off once it's done.");
  assert.equal(nextAction(bundle(480, [step("evaluation", "Rate the company", false, "host_evaluated")]), "evaluation", []).why, "It ticks itself once it's done.");
});

test("endorsement and acceptance steps link the Home button directly to Endorsements", () => {
  const e = nextAction(bundle(480, [step("pre", "Endorsement letter issued", false, "endorsement_issued")]), "pre", []);
  assert.equal(e.link?.href, "/student/endorsements");
  const a = nextAction(bundle(480, [step("pre", "Company acceptance confirmed", false, "acceptance_confirmed")]), "pre", []);
  assert.equal(a.link?.href, "/student/endorsements");
});

test("the current stage's open step comes first", () => {
  const b = bundle(480, [step("monitoring", "Weekly journal", false), step("evaluation", "Presentation", false)]);
  assert.equal(nextAction(b, "evaluation", []).heading, "Next: Presentation");
});

// F14 (2026-12-08): the first demo screen told a pre-practicum student with no company about the final grade.
const openRequirements = (company: { name: string } | null) => ({
  placement: { final_grade: null, required_hours: 480 },
  company,
  requirements: [{ requirement: { title: "Resume" }, latest: null }],
  steps: [],
});

test("a student not placed yet is not told about the final grade", () => {
  const a = nextAction(openRequirements(null), "pre", []);
  assert.equal(a.why, "Upload each one; your coordinator reviews it.");
});

test("a placed student still learns that the final grade waits on the requirements", () => {
  const a = nextAction(openRequirements({ name: "Bayside Cloud Works" }), "monitoring", []);
  assert.equal(a.why, "Your final grade unlocks once every requirement is approved.");
});

test("'every step is done' only when no step is open, and stops saying the grade is pending once encoded (F13)", () => {
  const b = bundle(480, [step("monitoring", "Required hours are reached", true, "hours_completed"), step("evaluation", "Presentation", true)]);
  const ungraded = nextAction(b, "evaluation", []);
  assert.equal(ungraded.heading, "Every step is done");
  assert.equal(ungraded.why, "Your coordinator will encode your final grade.");
  const graded = nextAction({ ...b, placement: { ...b.placement, final_grade: "P" } }, "evaluation", []);
  assert.equal(graded.why, "Your practicum is complete.");
});

// Walkthrough with aike (2026-12-12): with the waterfall on, the next step counts only the current
// phase's documents, so "7 remaining documents" no longer mixes in later phases.
test("with the waterfall on, only the current phase's documents count", () => {
  const b = {
    placement: { final_grade: null, required_hours: 300 },
    company: {},
    requirements: [
      { requirement: { title: "Resume (CV)", phase: "pre" as const }, latest: null },
      { requirement: { title: "Training Plan", phase: "deployment" as const }, latest: null },
      { requirement: { title: "Liability Waiver", phase: "deployment" as const }, latest: null },
    ],
    steps: [],
  };
  assert.equal(nextAction(b, "pre", [], true).heading, "Upload your Resume (CV)");
  assert.equal(nextAction(b, "deployment", [], true).heading, "Get your 2 remaining documents approved");
  assert.equal(nextAction(b, "pre", []).heading, "Get your 3 remaining documents approved");
});
