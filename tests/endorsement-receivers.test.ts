// Walk Student 7 (Endorsements), 2026-12-14: aike decided a new endorsement request notifies the program's
// coordinators only, not the admin (who covers every program). With no coordinator, the admin gets it, so a
// request never reaches nobody. Synthetic ids only. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const { requestReceivers } = await import("../lib/receivers.ts");

test("a new endorsement request goes to the program's coordinators, not the admin", () => {
  assert.deepEqual(requestReceivers(["coord-1", "coord-2"], ["admin-1"]), ["coord-1", "coord-2"]);
});

test("a program with no coordinator sends the request to the admin instead", () => {
  assert.deepEqual(requestReceivers([], ["admin-1"]), ["admin-1"]);
});

test("the same person is notified once", () => {
  assert.deepEqual(requestReceivers(["coord-1", "coord-1"], ["admin-1"]), ["coord-1"]);
});

test("D2/D4/D6 (aike 2026-12-14): no notice in the app goes to every admin beside the coordinators", () => {
  for (const file of ["student", "faculty", "hte", "coordinator"]) {
    const src = readFileSync(new URL(`../app/${file}/actions.ts`, import.meta.url), "utf8");
    assert.doesNotMatch(src, /staffUserIdsFor/, `app/${file}/actions.ts still notifies coordinators and every admin`);
  }
});
