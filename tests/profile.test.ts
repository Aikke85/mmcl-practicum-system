// Profiles for every role (DUR-16, docs/system-definition.md). Synthetic data only. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
const { normalizeContactNumber, accountFacts } = await import("../lib/profile.ts");

test("normalizeContactNumber keeps a plain number and trims it", () => {
  assert.equal(normalizeContactNumber("  +63 (2) 8123-4567 "), "+63 (2) 8123-4567");
});

test("normalizeContactNumber collapses inner spaces", () => {
  assert.equal(normalizeContactNumber("0917   000  0000"), "0917 000 0000");
});

test("normalizeContactNumber treats an empty field as clearing it", () => {
  assert.equal(normalizeContactNumber(""), null);
  assert.equal(normalizeContactNumber("   "), null);
  assert.equal(normalizeContactNumber(null), null);
});

test("normalizeContactNumber refuses letters, symbols and numbers without digits", () => {
  assert.equal(normalizeContactNumber("call me"), "invalid");
  assert.equal(normalizeContactNumber("0917;drop"), "invalid");
  assert.equal(normalizeContactNumber("+ - ( )"), "invalid");
});

test("normalizeContactNumber keeps 40 characters and refuses 41", () => {
  assert.equal(normalizeContactNumber("1".repeat(40)), "1".repeat(40));
  assert.equal(normalizeContactNumber("1".repeat(41)), "invalid");
});

const base = { full_name: "Test Person (demo)", email: "t@example.com", position: null, programName: null, companyName: null };

test("accountFacts shows the program for advisers and coordinators", () => {
  for (const role of ["faculty", "coordinator"]) {
    const rows = accountFacts({ ...base, role, roleLabel: "X", programName: "BS Information Technology" });
    assert.deepEqual(rows.map((r) => r[0]), ["Name", "Email", "Role", "Program"]);
    assert.equal(rows[3][1], "BS Information Technology");
  }
});

test("accountFacts says 'Not recorded' when an adviser has no program", () => {
  assert.equal(accountFacts({ ...base, role: "faculty", roleLabel: "X" })[3][1], "Not recorded");
});

test("accountFacts shows every program for admins and OSPGE staff", () => {
  for (const role of ["admin", "ospge"]) assert.equal(accountFacts({ ...base, role, roleLabel: "X" })[3][1], "Every program");
});

test("accountFacts shows company and position for supervisors, not a program", () => {
  const rows = accountFacts({ ...base, role: "hte", roleLabel: "Company Supervisor", companyName: "Demo Co", position: "HR Lead" });
  assert.deepEqual(rows.slice(2), [["Role", "Company Supervisor"], ["Company", "Demo Co"], ["Position", "HR Lead"]]);
});
