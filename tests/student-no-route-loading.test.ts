// Student walkthrough 2026-12-09, finding 3: with app/student/loading.tsx in place, an action that
// refreshes the page already open (a second "Withdraw request", "Mark all read" on /student) saved
// the change but left the button on "Saving…" and the page never updated. Removing that route-level
// loading boundary fixed it (verified on the production build, with and without the file, same script).
// The cause inside Next.js 15.5 is not verified; see docs/changes/2026-12-08-student-walkthrough.md.
// Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";

test("the student portal has no route-level loading.tsx (it froze same-page action refreshes)", () => {
  assert.equal(existsSync(new URL("../app/student/loading.tsx", import.meta.url)), false);
});

// Coordinator walkthrough 2026-12-09, lead (a): the same freeze on /coordinator/students/[id]
// (a second "Save placement" in a row stayed on "Saving…"). Both coordinator loading files removed.
test("the coordinator portal has no route-level loading.tsx (same freeze)", () => {
  for (const file of ["../app/coordinator/loading.tsx", "../app/coordinator/students/[id]/loading.tsx"]) {
    assert.equal(existsSync(new URL(file, import.meta.url)), false, file);
  }
});
