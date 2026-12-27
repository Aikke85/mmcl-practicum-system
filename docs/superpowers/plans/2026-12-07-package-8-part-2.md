# Package 8 part 2: fix and prove (plan, 2026-12-07)

Requirements: DUR-24, DUR-25, then the proofs in `docs/system-definition.md` section 4.7.
Calls marked **(Claude)** are mine, for aike to check.

## Decisions
- **DUR-24, "finished" (aike, 2026-12-07):** a student is finished when one of their placements, in any term, has status **Completed**. Only that status counts. Not completed and Withdrawn students still get a new record, so they can retake.
- **(Claude)** The same rule applies when a finished student signs in during a new term. Without it, `ensureCurrentPlacement` creates the record on their first visit and the fix does nothing. Such a student is shown their latest Completed placement instead of getting a new one.
- **(Claude)** The rule lives in a pure helper with no database calls (`lib/term-placements.ts`), so a unit test can prove it.
- **DUR-25:** one browser test per Settings part. Each test saves as the admin and checks the place where the saved setting is used. Synthetic names `E2E-SET-*`, removed after the test.

## Tasks
1. DUR-24 helper: `lib/term-placements.ts` with `finishedStudentIds(placements)` and `studentsNeedingPlacement(students, { active, has, finished })`. Unit tests in `tests/term-placements.test.ts`: Completed skips; Not completed, Withdrawn and pending don't; inactive and already-placed students are skipped as before.
2. DUR-24 wiring: `ensurePlacementsForTerm` and `ensureCurrentPlacement` in `lib/practicum.ts` use the helper. Update the `setCurrentTerm` message so it says how many finished students were skipped.
3. DUR-24 browser test: in `tests/e2e/terms.spec.ts`, mark one synthetic student's placement Completed, make a new term current, and check that student gets no record there while another student does. Put everything back afterwards.
4. DUR-25 browser tests in `tests/e2e/settings.spec.ts`:
   - Department and program with required hours: the admin saves both, and the program appears with its hours in the coordinator's account form (its program list).
   - Checklist item and blank form: the admin adds an item and uploads a blank form. The student sees the item on their tracker and can download the form.
   - Evaluation criterion: the admin adds a criterion, and it appears on the evaluation form that uses it.
5. 4.7 proofs, one e2e test each, most important first: adviser returns a journal, supervisor rejects a journal, supervisor records an absence, OSPGE renews an MOA and closes a posting, admin creates a staff account, then the coordinator's list. Whatever doesn't fit this session goes into the handoff. **2026-12-07:** done for the adviser, supervisor, OSPGE, admin and student (PRE-5, PRE-6, MAP-7 adviser); the coordinator's list is left. **2026-12-07, later:** the coordinator's list done (`coordinator-proofs.spec.ts` 7/7; the SIP report print was cut off and is fixed). Package 8 ✅.
6. Checks: build, lint, `npm test`, the new and changed specs. Then update the docs: definition rows, scoreboard, roadmap, status, change note.

## Done means (from the definition)
- DUR-24: opening a term gives no new record to a student whose placement is Completed.
- DUR-25: each Settings part saves once as the admin and shows where it is used.
