# 2026-11-20 · Coordinator class grade sheet

Approved by the owner (aike) on 2026-11-20 as the next item after the Students monitoring sheet.

## Why
`docs/architecture/irr-a3-a4-analysis.md` (IRR p.4, row 5): the Practicum Coordinator encodes letter grades, based on the consolidated evaluation reports, into the Official Grade Sheet. Until now the grade could only be entered on each student's page, one at a time. The 2016 IRR is not treated as current until matrix row C-1 is resolved, and the official grade sheet template and grading scale (matrix E-2) are not provided, so this is a project layout with a free-text grade.

## What changed
- **New page `/coordinator/grades` ("Grade sheet")**, menu item in the Students group right after Requirements (coordinator and admin; OSPGE is refused by `requireStaff`). Scope is exactly `coordinatorRows` (current term, own program, deactivated students left out). One row per student, by name: student (link) and student no.; adviser's evaluation (P/F/C or "Not yet"); company supervisor's performance evaluation ("Submitted (average)" or "Not yet"); documents "X of Y approved"; presentation score (read only); final grade input (max 20 characters).
  - Locked by C2 with no grade: the input is disabled and "Locked: N documents missing" links to the student page. Locked with a grade: the input stays enabled for clearing only.
  - One form, one "Save grades" button; it counts the changed grades and asks "Save grades for N students? New grades are sent to the students right away." Only changed rows are written. After the save each changed row shows "Saved" or why it was not saved.
  - Admins can view and download but not encode (unchanged rule: only the program's coordinator encodes the final grade).
  - Muted line: "Project layout, not the official grade sheet template (not provided yet)."
- **Shared grade rule `lib/grade-rules.ts` (`decideGrade`)**, pure, used by both `encodeGrade` (student page) and the new `saveGradeSheet` action: length cap (grade 20, notes 1,000 characters, now also enforced on the server), C2 lock (no new or changed grade while a required document is not approved; clearing allowed), only the program's coordinator encodes. `applyGrade` writes the row and notifies the student of a new grade exactly as before.
- **`encodeGrade` keeps its behaviour and messages**: length and lock refused before saving; the presentation still saves when an admin tries to change the grade ("Presentation saved. Only the program's practicum coordinator…"). Only difference: a grade over 20 characters or notes over 1,000 sent by a forged request are now refused.
- **`saveGradeSheet`** re-checks every row on the server: the placement must be one of `coordinatorMonitoring()`'s rows (so another program's or a deactivated student's placement is refused), and missing documents come from the same `requirementStates`/`missingRequirements` as the C2 lock. Refused rows are reported; the others still save. One `audit_log` "placement.grade" row per changed student (with `previous` and `via: "grade_sheet"`).
- **New route `/api/export/grades`** ("Download grade sheet (CSV)"): coordinator or admin, 403 otherwise; UTF-8 BOM; existing `toCsv` escaping and formula guard; `audit_log` "grades.download" after the file is built. Columns: Student no., Name, Program, Section, Practicum adviser, Adviser evaluation, Company supervisor evaluation, Documents approved, Documents required, Presentation score, Final grade, Grade notes. File name `grade-sheet-<program or all>-<term>-<YYYY-MM-DD>.csv`.
- Phones (390 px): the shared `Table` card pattern; the download button reads "Download CSV" on small screens (same accessible name).

## Files
- `app/coordinator/grades/page.tsx` (new), `components/practicum/GradeSheetSave.tsx` (new)
- `app/coordinator/actions.ts` (`encodeGrade` on the shared rule; new `saveGradeSheet`, helpers `canEncodeGrade`, `missingDocTitles`, `applyGrade`)
- `lib/grade-rules.ts` (new), `lib/coordinator.ts` (`coordinatorGradeSheet`, `gradeSheetCsvRows`)
- `app/api/export/grades/route.ts` (new), `components/layout/RoleShell.tsx` (menu item)
- `tests/grade-rules.test.ts` (new), `tests/e2e/grade-sheet.spec.ts` (new)
- Screenshots `docs/status/design/coordinator-grade-sheet-desktop.png`, `-phone.png`

## Live demo data
The e2e spec clears Gian's grade through the sheet (allowed while locked) and then restores the `final_grade` row exactly; forged saves for Bea (locked) and Carlo (BSCS) are refused. Before and after, as logged by the tests: Gian `letter_grade "P"`, `date_encoded 2026-11-16T02:40:26.375Z`, same `grade_id`; Bea none; Carlo none. The audit log keeps the test's "placement.grade" and "grades.download" entries (the table refuses deletes).

## Checks run (2026-11-20, on the PC)
- `npx tsc --noEmit`: exit 0. `npm run lint`: 0 errors, 1 pre-existing warning. `npm test`: 34 passed, 0 failed (6 new grade-rule tests).
- `npm run build`: succeeded.
- On the production build: `grade-sheet.spec.ts` 9/9, `students-monitoring.spec.ts` 6/6, existing coordinator/export/signed-out tests in `a11y.spec.ts` and `access.spec.ts` 57/57.
- `lifecycle.spec.ts` on the production build: with the default 120 s per-test limit the documents test timed out (2.0 min; it took 1.8 min earlier today), skipping the 2 tests after it. Rerun with `--timeout 240000`: 11/11, including "the coordinator encodes the grade and the student sees it", which goes through the refactored `encodeGrade`.
