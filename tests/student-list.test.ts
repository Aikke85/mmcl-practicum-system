// Practicum list upload: CSV parsing and the preview's verdicts (Microsoft sign-in plan, 2026-12-15).
// Synthetic data only (reserved year 2099). Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
const { parseCsv, readList, checkList, countVerdicts, TEMPLATE_CSV, MAX_LIST_ROWS } = await import("../lib/student-list.ts");

const HEADER = "student_number,school_email,first_name,last_name,program_code,year_level,section";
const existing = {
  user_id: "u1",
  student_id: "s1",
  email: "2099gstudent@live.mcl.edu.ph",
  student_number: "2099-000001",
  name: "Gian Student",
  program_id: "p-it",
  year_level: 4,
  listed: true,
};
const ctx = (over: Record<string, unknown> = {}) => ({
  programs: new Map([
    ["BSIT", "p-it"],
    ["BSCS", "p-cs"],
  ]),
  ownProgramId: "p-it",
  sections: new Map([["p-it", new Set(["bsit-4a"])]]),
  studentsByEmail: new Map([[existing.email, existing]]),
  studentsByNumber: new Map([[existing.student_number, existing]]),
  otherRoleEmails: new Set(["2099radviser@live.mcl.edu.ph"]),
  schoolDomains: ["live.mcl.edu.ph"],
  ...over,
});
const check = (lines: string[], over = {}) => {
  const { rows, error } = readList([HEADER, ...lines].join("\n"));
  assert.equal(error, null);
  return checkList(rows, ctx(over));
};

test("parseCsv handles quotes, doubled quotes, CRLF, a BOM and blank lines", () => {
  assert.deepEqual(parseCsv('﻿a,"b, c","d ""e"""\r\n\r\nf,g,h\n'), [
    ["a", "b, c", 'd "e"'],
    ["f", "g", "h"],
  ]);
});

test("readList needs the required columns, in any order and case", () => {
  assert.match(readList("email,name\nx,y").error ?? "", /Missing: student_number/);
  const { rows, error } = readList("School_Email,Student_Number,First_Name,Last_Name,Program_Code\n2099X@LIVE.MCL.EDU.PH,1,A,B,BSIT");
  assert.equal(error, null);
  assert.equal(rows[0].school_email, "2099x@live.mcl.edu.ph");
  assert.equal(rows[0].line, 2);
});

test("readList refuses an empty file and more than the row limit", () => {
  assert.match(readList("").error ?? "", /empty/);
  const many = [HEADER, ...Array.from({ length: MAX_LIST_ROWS + 1 }, (_, i) => `n${i},x${i}@live.mcl.edu.ph,A,B,BSIT,,`)].join("\n");
  assert.match(readList(many).error ?? "", /up to 500/);
});

test("the template passes its own checks as a new student", () => {
  const { rows } = readList(TEMPLATE_CSV);
  const [r] = checkList(rows, ctx());
  assert.equal(r.verdict, "new");
  assert.equal(r.name, "Juan Dela Cruz");
});

test("a new student, an unchanged one and an updated one", () => {
  const out = check([
    "2099-000002,2099bstudent@live.mcl.edu.ph,Bea,Student,bsit,3,",
    "2099-000001,2099gstudent@live.mcl.edu.ph,Gian,Student,BSIT,4,",
    "2099-000001,2099GSTUDENT@live.mcl.edu.ph,Gian,Student,BSIT,4,",
  ]);
  assert.deepEqual(out.map((r) => r.verdict), ["new", "unchanged", "duplicate"]);
  const renamed = check(["2099-000001,2099gstudent@live.mcl.edu.ph,Gian Paolo,Student,BSIT,4,"])[0];
  assert.equal(renamed.verdict, "updated");
  assert.match(renamed.reason, /name "Gian Student" → "Gian Paolo Student"/);
});

test("a student removed from the term's list is updated (added back), not new", () => {
  const off = { ...existing, listed: false };
  const r = check(["2099-000001,2099gstudent@live.mcl.edu.ph,Gian,Student,BSIT,4,"], { studentsByEmail: new Map([[off.email, off]]), studentsByNumber: new Map([[off.student_number, off]]) })[0];
  assert.equal(r.verdict, "updated");
  assert.match(r.reason, /added to this term's list/);
});

test("each kind of error has its own reason", () => {
  const out = check([
    ",2099a@live.mcl.edu.ph,A,B,BSIT,,",
    "1,not-an-email,A,B,BSIT,,",
    "2,someone@gmail.com,A,B,BSIT,,",
    "3,2099c@live.mcl.edu.ph,A,B,BSXX,,",
    "4,2099d@live.mcl.edu.ph,A,B,BSCS,,",
    "5,2099e@live.mcl.edu.ph,A,B,BSIT,9,",
    "6,2099f@live.mcl.edu.ph,A,B,BSIT,4,BSIT-9Z",
    "7,2099radviser@live.mcl.edu.ph,A,B,BSIT,,",
    "2099-000001,2099other@live.mcl.edu.ph,A,B,BSIT,,",
    "8,2099gstudent@live.mcl.edu.ph,Gian,Student,BSIT,,",
  ]);
  assert.ok(out.every((r) => r.verdict === "invalid"));
  assert.deepEqual(
    out.map((r) => r.reason.split(" ")[0]),
    ["Missing", "Not", "Not", "No", "Not", "Year", "No", "This", "Student", "This"],
  );
  assert.match(out[2].reason, /@live\.mcl\.edu\.ph/);
  assert.match(out[4].reason, /Not your program/);
  assert.match(out[8].reason, /already belongs to 2099gstudent/);
  assert.match(out[9].reason, /already has student number 2099-000001/);
});

test("an admin (no own program) may upload any program; an existing student in another program is refused", () => {
  assert.equal(check(["4,2099d@live.mcl.edu.ph,A,B,BSCS,,"], { ownProgramId: null })[0].verdict, "new");
  assert.match(check(["2099-000001,2099gstudent@live.mcl.edu.ph,Gian,Student,BSCS,4,"], { ownProgramId: null })[0].reason, /another program/);
});

test("a known section is accepted, case ignored", () => {
  assert.equal(check(["9,2099h@live.mcl.edu.ph,A,B,BSIT,4,bsit-4A"])[0].verdict, "new");
});

test("countVerdicts adds up every row", () => {
  const out = check(["2099-000002,2099bstudent@live.mcl.edu.ph,Bea,Student,BSIT,3,", "x,bad,A,B,BSIT,,"]);
  assert.deepEqual(countVerdicts(out), { new: 1, updated: 0, unchanged: 0, duplicate: 0, invalid: 1 });
});
