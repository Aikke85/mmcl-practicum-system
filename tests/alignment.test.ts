// Skill match: a student who clears every minimum should still see which companies
// fit their strengths best, instead of "100% match" on every company. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
const { alignment, compareFit } = await import("../lib/alignment.ts");

test("no documented requirements gives no match", () => {
  assert.deepEqual(alignment({ web: 4 }, {}), { match: null, meetsAll: false, gaps: [], strength: null });
});

test("partial match lists the gaps", () => {
  const r = alignment({ web: 2, db: 4 }, { web: 4, db: 4 });
  assert.equal(r.match, 75);
  assert.equal(r.meetsAll, false);
  assert.deepEqual(r.gaps, [{ cluster: "web", required: 4, actual: 2 }]);
});

test("strength separates companies the student fully meets", () => {
  const scores = { web: 5, db: 2, net: 3 };
  const webCo = alignment(scores, { web: 2 });
  const dbCo = alignment(scores, { db: 2 });
  assert.equal(webCo.meetsAll && dbCo.meetsAll, true);
  assert.equal(webCo.match, 100);
  assert.equal(dbCo.match, 100);
  assert.equal(webCo.strength, 100);
  assert.equal(dbCo.strength, 40);
  assert.ok(compareFit(webCo, dbCo) < 0, "the company that needs the student's strongest skill ranks first");
});

test("fully met ranks above partly met", () => {
  const full = alignment({ web: 3 }, { web: 3 });
  const part = alignment({ web: 3, db: 1 }, { web: 3, db: 5 });
  assert.ok(compareFit(full, part) < 0);
});
