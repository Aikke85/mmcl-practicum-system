// Adviser walkthrough 2026-12-09, finding A1: with app/faculty/loading.tsx in place, a second action
// in a row on /faculty/students/[id] (acknowledge a journal, log a visit, update the P/F/C) and
// "Mark all read" on /faculty saved the change but left the button on "Saving…"/"Marking…".
// Same freeze as student finding 3; see docs/changes/2026-12-09-adviser-walkthrough.md.
// Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";

test("the adviser portal has no route-level loading.tsx (it froze same-page action refreshes)", () => {
  for (const file of ["../app/faculty/loading.tsx", "../app/faculty/students/[id]/loading.tsx"]) {
    assert.equal(existsSync(new URL(file, import.meta.url)), false, file);
  }
});
