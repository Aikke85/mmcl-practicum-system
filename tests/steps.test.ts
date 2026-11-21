// Bug B1 (2026-11-16): a coordinator could tick a document step and save an "approved"
// document with no file. Only steps with no file and no automatic rule may be ticked. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
const { isManualStep } = await import("../lib/steps.ts");

test("a document step can't be ticked by hand", () => {
  assert.equal(isManualStep({ requires_file: true, auto_key: null }), false);
});

test("an automatic step can't be ticked by hand", () => {
  assert.equal(isManualStep({ requires_file: false, auto_key: "adviser_assigned" }), false);
});

test("a plain step (orientation, clearance) can be ticked", () => {
  assert.equal(isManualStep({ requires_file: false, auto_key: null }), true);
  assert.equal(isManualStep({ requires_file: false, auto_key: undefined }), true);
});
