# 2026-11-30 · Pre-practicum gaps (PRE-1, PRE-3, PRE-8)

Roadmap package 3 of `docs/superpowers/plans/2026-11-27-defense-roadmap.md`. Plan: `docs/superpowers/plans/2026-11-30-pre-practicum-gaps.md` (approved by aike 2026-11-30 with the defaults: not-accepted list on Endorsements, the student can open the scan, bulk "Mark qualified").

## Why
Three Must items were left in the pre-practicum stage: no way to mark a student qualified (PRE-1), no optional scan on the outside-office steps the coordinator ticks (PRE-3), and no list of students a company did not accept (PRE-8; the student's report existed but had never been saved). No practicum rule is added: "Qualified" is a mark and a filter only and blocks nothing (system-definition §5), because the qualification rule is not confirmed for every program.

## What changed
- **Database** (`supabase/migrations/20261130012844_pre_practicum_gaps.sql`, applied to `practicum-dev` on 2026-11-30): `placement.qualified_at`, `placement.qualified_by` (→ `users`), per placement so each term keeps its own mark; `student_hte_preference.answered_at` (when the student reported the company's answer; older answers stay empty and show "—"). No change for the scan: the tick row in `student_stage_submission` already has the file columns. To undo: `alter table placement drop column qualified_at, drop column qualified_by; alter table student_hte_preference drop column answered_at;`.
- **`lib/pre-practicum.ts`** (new, unit tested in `tests/pre-practicum.test.ts`, 5 tests): the qualified filter, the bulk choice, and the not-accepted rows with what happened next (placed / new request open / no new request yet; students with nothing yet first).
- **PRE-1:** "Mark qualified" / "Undo" at the top of the Placement section on the coordinator's student page; on the Students list a "Qualified" filter (also in the CSV, with a "Qualified" date column), a green "Qualified <date>" under the name, and "Mark qualified" / "Undo qualified" for the ticked students (the toolbar now shows even when the term has no sections). `setQualified` keeps the first date for students already qualified; staff outside the program are ignored as with sections. Audit `placement.qualified`.
- **PRE-3:** under a ticked plain step, "Attach scan (optional)" (PDF, JPG or PNG, 4 MB; encrypted and signed like every upload, Encrypt-then-MAC). Once attached: "View scan" and "Remove". Unticking the step removes its scan too. The adviser's checklist and the student's dashboard show "View scan"; opening goes through `/api/files/<id>`, so the existing access check applies (staff of the program, the adviser, the student). Actions `attachStepScan`, `removeStepScan`; audit `placement.step_scan`.
- **PRE-8:** `reportEndorsementOutcome` now saves `answered_at`. The coordinator's Endorsements page has a new "Not accepted by the company" table: student, company and letter, reported date, and what happened since. Own program for a coordinator, every program for an admin (same scope as the page).

## Verified (2026-11-30)
- `npm test` 63/63 (5 new), `npx tsc --noEmit`, `npm run lint` 0 errors (1 old warning), `npm run build` OK.
- Browser test `tests/e2e/pre-practicum.spec.ts` 3/3 on a production build: qualify, filter both ways, bulk undo; tick, attach, open as coordinator and as the student, the stored file is not plain PDF, untick removes row and file; the student reports "Not accepted" (first save of that report) and the row appears on the list. Cleanup checked in the database afterwards (no `E2E-PRE-*` rows, no scan files, Gian's mark restored).
- Existing browser tests on the same build: `sections`, `students-monitoring`, `lifecycle`, `access`, `a11y`: 121 of 122 passed; the one failure was the CSV column check in `students-monitoring.spec.ts`, expected after the new "Qualified" column. Expectation updated; that file then passed 6/6.

## Found while testing
- A button with its own `formAction` loses its `name`/`value` (React uses the name for the action), so the bulk qualified buttons are two actions (`markSelectedQualified`, `undoSelectedQualified`). See lessons-learned 2026-11-30.
- A link whose hidden text sits in an `sr-only` span gets a space in its accessible name ("View scan : …"); the scan links use `aria-label` instead.

## Not done / unverified
- Not checked on the live Vercel deployment (not pushed).
- The migration must exist in the database before this code is deployed: `reportEndorsementOutcome` writes `answered_at`, so a deploy without it would break the student's answer.
