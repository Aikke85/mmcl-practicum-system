// Pre-practicum gaps (package 3: PRE-1 qualified mark, PRE-8 not-accepted list). Synthetic data only. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
const { matchesQualified, parseQualifiedChoice, notAcceptedRows } = await import("../lib/pre-practicum.ts");

test("matchesQualified: yes, no, and everyone", () => {
  const yes = { qualified_at: "2026-11-30T01:00:00Z" };
  const no = { qualified_at: null };
  assert.equal(matchesQualified(yes, "yes"), true);
  assert.equal(matchesQualified(no, "yes"), false);
  assert.equal(matchesQualified(yes, "no"), false);
  assert.equal(matchesQualified(no, "no"), true);
  assert.equal(matchesQualified(no, ""), true);
  assert.equal(matchesQualified(yes, undefined), true);
  assert.equal(matchesQualified(no, "maybe"), true);
});

test("parseQualifiedChoice refuses anything but 1 or 0", () => {
  assert.equal(parseQualifiedChoice("1"), true);
  assert.equal(parseQualifiedChoice("0"), false);
  assert.equal(parseQualifiedChoice(""), null);
  assert.equal(parseQualifiedChoice(null), null);
  assert.equal(parseQualifiedChoice("yes"), null);
});

const e = (id: string, placement_id: string, status: string, created_at: string, answered_at: string | null = null) => ({ id, placement_id, status, created_at, answered_at });

test("notAcceptedRows lists only not-accepted answers, with what happened next", () => {
  const all = [
    e("a1", "pA", "not_accepted", "2026-11-01", "2026-11-05"), // nothing since
    e("b1", "pB", "not_accepted", "2026-11-01", "2026-11-03"),
    e("b2", "pB", "requested", "2026-11-06"), // new request after the no
    e("c1", "pC", "not_accepted", "2026-11-01", "2026-11-02"),
    e("c2", "pC", "accepted", "2026-11-04"), // placed
    e("d1", "pD", "issued", "2026-11-01"), // not a "no": left out
  ];
  const rows = notAcceptedRows(all, () => false);
  assert.deepEqual(
    rows.map((r) => [r.endorsement.id, r.next]),
    [
      ["a1", "nothing_yet"],
      ["b1", "new_request"],
      ["c1", "placed"],
    ],
  );
});

test("notAcceptedRows: an open request made before the no does not count as new; a company on the placement counts as placed", () => {
  const all = [e("x1", "pX", "issued", "2026-10-01"), e("x2", "pX", "not_accepted", "2026-10-05", "2026-10-09"), e("y1", "pY", "not_accepted", "2026-10-01")];
  const rows = notAcceptedRows(all, (id) => id === "pY");
  assert.deepEqual(
    rows.map((r) => [r.endorsement.id, r.next]),
    [
      ["x2", "nothing_yet"],
      ["y1", "placed"],
    ],
  );
});

test("notAcceptedRows puts students with nothing yet first, newest answer first within each group", () => {
  const all = [e("o", "p1", "not_accepted", "2026-11-01", "2026-11-02"), e("n", "p2", "not_accepted", "2026-11-01", "2026-11-20"), e("old", "p3", "not_accepted", "2026-09-01")];
  assert.deepEqual(
    notAcceptedRows(all, () => false).map((r) => r.endorsement.id),
    ["n", "o", "old"],
  );
});
