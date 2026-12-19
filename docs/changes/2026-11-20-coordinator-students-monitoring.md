# 2026-11-20 · Coordinator Students page as the monitoring sheet

Approved by the owner (aike) on 2026-11-20: "execute it if it means that they will stick to our system more instead of them going back to excel".

## What changed
- **`/coordinator/students`** now shows, one row per student: name (a link to the student) and student no.; status; company with the company supervisor below ("No supervisor yet"); start to end date ("Not set"); practicum adviser with "Last visit <date>" or "No visit yet"; approved hours of required hours (percent); documents "<approved> of <required> approved" with "<n> missing" in the warning color; grade; Open.
- Search and status filter stay. The program filter now shows for **admins only** (a coordinator has one program). Admins also see the program code next to the student no.
- **"Download as Excel (CSV)"** button on the card header. It keeps the current search, status and (admin) program filters.
- **New route `/api/export/students`**: coordinator or admin only (403 otherwise, same check as `/api/export/report`). Same scope as the page (`coordinatorRows`: own program for a coordinator, every program for an admin, deactivated students left out). UTF-8 BOM, the existing `toCsv` escaping and formula guard (`= + - @` cells get a leading `'`). Writes an `audit_log` row `students.download` (filters and row count) only after the file is built. File name `students-<program or all>-<YYYY-MM-DD>.csv` (Manila date).
  CSV columns: Student no., Name, Program, Section, Status, Company, Company supervisor, Position, Type of OJT, Start date, End date, Practicum adviser, Visits, Last visit, Hours approved, Required hours, Documents approved, Documents required, Missing documents (joined with "; "), Final grade.
- **Data loading is batched**: `coordinatorMonitoring()` in `lib/coordinator.ts` takes `coordinatorRows()` and adds one query each for checklist stages, document submissions and adviser visits for all rows at once (no per-student `loadPlacementBundle`).
- **One rule for "missing documents"**: `stagesForProgram`, `RequirementState` and `missingRequirements` moved from `lib/practicum.ts` to the new database-free `lib/requirements.ts` (re-exported from `lib/practicum.ts`, so existing imports are unchanged), with a new `requirementStates()` used by both `loadPlacementBundle` and the Students sheet. The count on the sheet is therefore the same rule as the grade lock (owner decision C2).
- Phones (390 px): the shared `Table` already turns rows into labelled cards below 640 px; no sideways page scroll (checked by axe/e2e).

## Why (evidence)
Both coordinator interviews in `docs/evidence/institutional/` describe keeping practicum records in Excel:
- *Interview Transcription Sir Alex.pdf*, pp. 4–5: student entries come in through a Google Form into Excel/CSV, and he keeps an Excel file to see who has a company and who does not.
- *Interview Transcription Ma'am Sude.pdf*, p. 15: "one Excel file" is her main tool, and she notes it is easily edited or erased because everyone has editing access.
Respondent evidence for two programs, not a school-wide rule. The specific columns of their sheets (supervisor, entry/exit dates, adviser visits) come from the brief and were not re-verified line by line here. The page adds no new rule; it only shows data the system already holds.

## Files
- `app/coordinator/students/page.tsx` (rewritten table and filters)
- `app/api/export/students/route.ts` (new)
- `lib/coordinator.ts` (`coordinatorMonitoring`, `filterStudentRows`, `monitoringCsvRows`)
- `lib/requirements.ts` (new, pure) and `lib/practicum.ts` (uses it; unused `Submission` import removed)
- `tests/requirements.test.ts` (new unit tests), `tests/e2e/students-monitoring.spec.ts` (new e2e)
- `docs/status/features-by-role.md` (Students row), screenshots `docs/status/design/coordinator-students-monitoring-desktop.png` and `-phone.png`

## Checks run (2026-11-20, on the PC)
- `npx tsc --noEmit`: exit 0.
- `npm run lint`: 0 errors, 1 warning (pre-existing `<img>` in `app/endorsement/[id]/page.tsx`).
- `npm test`: 28 passed, 0 failed (includes the 3 new requirement tests).
- New e2e `students-monitoring.spec.ts`: 6 passed (dev server) and 6 passed again on the production build.
- Existing e2e, coordinator/export/signed-out parts of `a11y.spec.ts` and `access.spec.ts`: 57 passed.
- `lifecycle.spec.ts`: on the dev server 8 passed, 1 failed (the documents/grade-lock test hit the 120 s test timeout on its last review step, after the grade-lock assertion had passed); on the production build all 11 passed (that test took 1.8 min, close to the limit).
- `npm run build`: succeeded.
