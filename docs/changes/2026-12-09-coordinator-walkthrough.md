# Practicum Coordinator walkthrough, 2026-12-09 (PLT-4)

One throwaway synthetic student ("Walkthrough Coordinator Student (test)", 2099-9903, `2099test.walkthrough3@live.mcl.edu.ph`), created through the coordinator's account form. The coordinator's same-page actions were run twice in a row on a production build (`npm start`) against the dev database (`practicum-dev`, also the live site's), with a temporary untracked spec (`tests/e2e/walkthrough-coordinator.spec.ts`, demo coordinator account).

## Findings and fixes

| Lead | What happened | Fix | Commit |
|---|---|---|---|
| (a) route loading boundary | With `app/coordinator/loading.tsx` and `app/coordinator/students/[id]/loading.tsx` in place, the first "Save placement" took 3.3 s; a second one in a row stayed on "Saving…" (still after 20 s) and the page stopped responding ("Mark qualified" could not be clicked for 5 minutes). Same freeze as student finding 3. | Both files removed (aike's OK). `tests/student-no-route-loading.test.ts` now also keeps them out. Trade-off: no grey placeholder between coordinator pages. | `4008aa2` |
| (b) 3 stale e2e tests | `grade-sheet.spec.ts` (2 tests) expected Gian to have a final grade, removed in F3; `access.spec.ts` "bug B1" used a hardcoded placement that no longer exists. | The grade tests seed a temporary "(test)" grade and restore Gian's row; B1 uses Gian's placement and a document step of his program. Both files 52/52; grade rows before = after (none). | `0d6b311` |
| (c) letter counter | `lifecycle.spec.ts` issues one real letter; its cleanup deleted the letter but left `endorsement_counter` raised, so every full e2e run used up an END number. | The test remembers the counter and puts it back after its cleanup, only when no remaining letter uses a higher number. `lifecycle.spec.ts` 11/11, counter 2026 before = 25, after = 25. | `4fe0e53` |

Test-side note: Playwright's `page.waitForFunction` is refused by the app's Content Security Policy (no `unsafe-eval`); the temporary spec polls with `page.evaluate` instead.

## Checked after the fix (production build with `4008aa2`, times per action)

- Save placement twice: 3.5 s, 4.7 s. Mark qualified / Undo / Mark qualified on the student page: 2.6 to 2.8 s each. Dashboard "Mark all read": 2.3 s, button gone after (the coordinator's 26 unread notifications were set back to unread right after).
- Accounts: deactivate / reactivate twice (3.2 to 4.4 s), reset password twice (2.6 s, 5.2 s).
- Faculty assignment: assign an adviser to the test student (6.0 s); the student leaves the unassigned list.
- Sections: add, rename, rename back, delete (2.6 to 4.1 s); move the student into the section and out of it, twice (4.8 to 6.1 s).
- Students list: tick the student, Mark qualified / Undo qualified, twice (3.7 to 4.5 s).
- Student page: tick and untick the manual step "Practicum orientation attended", twice (4.7 to 7.3 s; the 188 ms of the first untick is a measuring artefact: the previous "Step updated." was still on screen; the next tick proved the untick happened).
- Every menu page (16, dashboard to FAQ): status 200, no error text, 1.7 to 4.8 s.
- Covered by e2e runs this session: issuing a letter, document approve and return, encoding a grade (`lifecycle.spec.ts` 11/11); the grade sheet (`grade-sheet.spec.ts`).

## Not tested

- Announcements (Communication) and the Checklist "Send" form buttons: they notify demo users; only with aike's OK and an SQL cleanup right after (decision 2026-12-09).
- CSV student import, step scan attach and remove, report and SIP downloads in this walkthrough (each has an older e2e proof).
- A real touch phone (dry run 2).

## Other

- `npx tsc --noEmit` reports two errors in `tests/demo-data.test.ts` (lines 140 and 142, `'gabriel' is possibly 'undefined'`), unchanged since `6bce845`. `npm run build` does not type-check the tests, so it passes. Not fixed here (outside this task).
- Another session did the adviser walkthrough in the same folder at the same time (`app/faculty/loading.tsx`, its own change note); its files were left out of these commits.

## Cleanup

- `npm run backup` first (`../backups`, 2026-12-09).
- `scripts/cleanup-test-data.mjs`: added the test student's email. Dry run: 1 account, 1 student, 1 placement, 0 uploads, 1 notification ("Your practicum adviser was assigned"). Applied on aike's OK; the dry run after shows 0.
- Checked after (read-only): no `users` row, sign-in account or notification naming the test student; no WALK-TEST section; `endorsement_counter` 2026 = 25. `audit_log` rows are kept, as in earlier cleanups.
- Missed by the script and the name check, found later by the adviser session: the demo adviser's unread "1 practicum student was assigned to you" (link `/faculty`, from the walkthrough's adviser assignment; it names no student or placement). Deleted by id on aike's OK; 0 such notices left.
- Already gone: the temporary section WALK-TEST (test) (deleted by the walkthrough itself).

## Checks

`npm run build` passed, `npm run lint` 0 errors (1 old warning), `npm test` 118/118 (after `4008aa2`).
