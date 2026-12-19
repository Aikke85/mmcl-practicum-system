// Which weekly journals wait for the adviser (adviser walkthrough finding A2, 2026-12-09): the
// dashboard counted weeks still waiting for the company supervisor. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
const { adviserCanReview } = await import("../lib/journal-review.ts");

test("with a supervisor, only weeks the supervisor approved wait for the adviser", () => {
  assert.equal(adviserCanReview({ status: "submitted", rep_status: "approved" }, true), true);
  assert.equal(adviserCanReview({ status: "submitted", rep_status: "pending" }, true), false);
});

test("without a supervisor, every submitted week waits for the adviser", () => {
  assert.equal(adviserCanReview({ status: "submitted", rep_status: "pending" }, false), true);
});

test("rejected, acknowledged and returned weeks never wait for the adviser", () => {
  assert.equal(adviserCanReview({ status: "submitted", rep_status: "rejected" }, true), false);
  assert.equal(adviserCanReview({ status: "submitted", rep_status: "rejected" }, false), false);
  assert.equal(adviserCanReview({ status: "acknowledged", rep_status: "approved" }, true), false);
  assert.equal(adviserCanReview({ status: "returned", rep_status: "approved" }, true), false);
});
