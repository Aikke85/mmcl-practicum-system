// Student walkthrough 2026-12-08, finding 1: Companies said "Below their level in Data Management
// (you're Working, they ask Working)". The cluster level is an average (2.5); the match compares it
// exactly (2.5 < 3), but the word rounded it up to "Working". Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
const { levelWord } = await import("../lib/constants.ts");

test("a whole level reads as its word", () => {
  assert.equal(levelWord(1), "No experience");
  assert.equal(levelWord(3), "Working");
  assert.equal(levelWord(5), "Advanced");
});

test("an average between two levels names both, never the higher one alone", () => {
  assert.equal(levelWord(2.5), "between Basic and Working");
  assert.equal(levelWord(3.67), "between Working and Proficient");
  assert.equal(levelWord(4.33), "between Proficient and Advanced");
});

test("a stored average that is a whole number after rounding reads as that level", () => {
  assert.equal(levelWord(3.0000001), "Working");
});

test("values outside 1 to 5 stay on the scale", () => {
  assert.equal(levelWord(0), "No experience");
  assert.equal(levelWord(6), "Advanced");
});
