// Practicum sections (DUR-2, docs/system-definition.md). Synthetic data only. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
const { normalizeSectionName, sectionNameTaken, sectionFitsPlacement, canDeleteSection, splitByProgram, matchesSection, parseSectionChoice } = await import("../lib/sections.ts");

const sec = (id: string, name: string, program_id = "p1", term_id = "t1") => ({ id, name, program_id, term_id });

test("normalizeSectionName trims and collapses inner spaces", () => {
  assert.equal(normalizeSectionName("  BSIT  4A "), "BSIT 4A");
});

test("normalizeSectionName refuses empty and blank names", () => {
  assert.equal(normalizeSectionName(""), null);
  assert.equal(normalizeSectionName("   "), null);
});

test("normalizeSectionName keeps 40 characters and refuses 41", () => {
  assert.equal(normalizeSectionName("a".repeat(40)), "a".repeat(40));
  assert.equal(normalizeSectionName("a".repeat(41)), null);
});

test("sectionNameTaken ignores case", () => {
  assert.equal(sectionNameTaken([sec("a", "BSIT-4A")], "bsit-4a"), true);
  assert.equal(sectionNameTaken([sec("a", "BSIT-4A")], "BSIT-4B"), false);
});

test("sectionNameTaken ignores the section being renamed", () => {
  assert.equal(sectionNameTaken([sec("a", "BSIT-4A")], "bsit-4a", "a"), false);
});

test("sectionFitsPlacement needs the same term and program", () => {
  const s = sec("a", "4A");
  assert.equal(sectionFitsPlacement(s, { term_id: "t1" }, "p1"), true);
  assert.equal(sectionFitsPlacement(s, { term_id: "t2" }, "p1"), false);
  assert.equal(sectionFitsPlacement(s, { term_id: "t1" }, "p2"), false);
  assert.equal(sectionFitsPlacement(s, { term_id: null }, "p1"), false);
  assert.equal(sectionFitsPlacement(s, { term_id: "t1" }, null), false);
});

test("canDeleteSection only when no student uses it", () => {
  assert.equal(canDeleteSection(0), true);
  assert.equal(canDeleteSection(1), false);
});

test("splitByProgram keeps the section's program and skips the rest", () => {
  const { fit, skipped } = splitByProgram([{ programId: "p1" }, { programId: "p2" }, { programId: null }], "p1");
  assert.equal(fit.length, 1);
  assert.equal(skipped.length, 2);
});

test("matchesSection: a section id keeps only that section", () => {
  assert.equal(matchesSection({ section: { id: "a" } }, "a"), true);
  assert.equal(matchesSection({ section: { id: "b" } }, "a"), false);
  assert.equal(matchesSection({ section: null }, "a"), false);
});

test('matchesSection: "none" keeps rows without a section', () => {
  assert.equal(matchesSection({ section: null }, "none"), true);
  assert.equal(matchesSection({ section: { id: "a" } }, "none"), false);
});

test("matchesSection: an empty filter keeps all", () => {
  assert.equal(matchesSection({ section: null }, ""), true);
  assert.equal(matchesSection({ section: { id: "a" } }, undefined), true);
});

test("parseSectionChoice: nothing chosen is refused, so a missed pick never clears sections", () => {
  assert.equal(parseSectionChoice(""), null);
  assert.equal(parseSectionChoice(null), null);
});

test('parseSectionChoice: "none" removes, an id moves', () => {
  assert.deepEqual(parseSectionChoice("none"), { remove: true });
  assert.deepEqual(parseSectionChoice("abc"), { sectionId: "abc" });
});
