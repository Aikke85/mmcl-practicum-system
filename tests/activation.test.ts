// Company supervisor activation codes (Microsoft sign-in plan, 2026-12-15). Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
const { generateCode, normalizeCode, looksLikeCode, codeMessage, activationProblem, expiryFrom, CODE_DAYS, CODE_MAX_ATTEMPTS } = await import("../lib/activation.ts");

test("codes look like XXXX-XXXX, without 0, O, 1, I or L, and differ each time", () => {
  const codes = new Set(Array.from({ length: 200 }, () => generateCode()));
  assert.equal(codes.size, 200);
  for (const c of codes) {
    assert.match(c, /^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    assert.doesNotMatch(c, /[01OIL]/);
  }
});

test("typing is forgiving: case, spaces and dashes don't matter", () => {
  assert.equal(normalizeCode(" k7qm - 3xpa "), "K7QM3XPA");
  assert.ok(looksLikeCode("k7qm3xpa"));
  assert.ok(!looksLikeCode("my password 1"));
  assert.ok(!looksLikeCode("K7QM-3XP0"), "0 is not in the alphabet");
});

test("the hashed text ties a code to one account", () => {
  assert.equal(codeMessage("u1", "k7qm-3xpa"), codeMessage("u1", "K7QM3XPA"));
  assert.notEqual(codeMessage("u1", "K7QM3XPA"), codeMessage("u2", "K7QM3XPA"));
});

test("a code works once, until it expires, and for a limited number of tries", () => {
  const now = new Date("2099-01-10T00:00:00Z");
  const fresh = { expires_at: expiryFrom(now).toISOString(), attempts: 0, used_at: null, revoked_at: null };
  assert.equal(activationProblem(fresh, now), null);
  assert.equal(activationProblem(null, now), "none");
  assert.equal(activationProblem({ ...fresh, used_at: now.toISOString() }, now), "used");
  assert.equal(activationProblem({ ...fresh, revoked_at: now.toISOString() }, now), "revoked");
  assert.equal(activationProblem({ ...fresh, attempts: CODE_MAX_ATTEMPTS }, now), "locked");
  assert.equal(activationProblem({ ...fresh, attempts: CODE_MAX_ATTEMPTS - 1 }, now), null);
  const later = new Date(now.getTime() + CODE_DAYS * 24 * 60 * 60 * 1000);
  assert.equal(activationProblem(fresh, later), "expired");
  assert.equal(activationProblem(fresh, new Date(later.getTime() - 1000)), null);
});
