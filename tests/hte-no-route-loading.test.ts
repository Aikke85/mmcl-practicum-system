// Supervisor walk 2026-12-10, finding H1: with app/hte/loading.tsx in place, a second action in a
// row on /hte/trainees/[id] (approve a day, record attendance) and "Mark all read" on /hte saved
// the change but left the button on "Saving…"/"Marking…". Same freeze as student finding 3,
// coordinator lead a and adviser A1; see docs/changes/2026-12-10-supervisor-hand-walk.md.
// Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";

test("the supervisor portal has no route-level loading.tsx (it froze same-page action refreshes)", () => {
  for (const file of ["../app/hte/loading.tsx", "../app/hte/trainees/[id]/loading.tsx"]) {
    assert.equal(existsSync(new URL(file, import.meta.url)), false, file);
  }
});
