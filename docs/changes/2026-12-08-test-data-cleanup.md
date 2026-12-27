# 2026-12-08: test leftovers removed from the live data (PLT-4, findings F1 and F2)

Plan: `docs/superpowers/plans/2026-12-08-live-data-cleanup.md`. The dev database is also what the live site shows.

## What changed
- New script `scripts/cleanup-test-data.mjs` (`npm run cleanup-test-data`): dry run by default; `--apply` deletes and refuses without today's backup. It picks rows by exact names, emails and titles, and stops if a row outside the list depends on one it would delete. It creates nothing except the sample blank form.
- Applied on 2026-12-08 after `npm run backup` and aike's OK. Deleted:
  - 4 test accounts (Test New Student, Retest Student Created/One/Two) with their sign-in accounts, 4 placements and 8 uploads;
  - section RETEST; companies RETEST Admin, RETEST OSPGE and Laguna Tech Startup Inc. (test), with 2 MOAs, 2 postings and Gian's letter END-2026-0003;
  - department RTST and the term RETEST Term 2099;
  - 3 RETEST announcements and 49 notifications;
  - Gian's retest rows: 2 journals, 4 letter requests (incl. END-2026-0006), 2 resume uploads, 1 visit with its proof.
- The Practicum Intent Form's blank form is now `Practicum-Intent-Form-sample.pdf`: "sample blank form, not the official OVPAA-030A form" (aike's choice; it replaces RETEST-blank-intent-form.pdf).
- Kept: audit_log, demo and seed accounts, Gian's grade P.
- Side effect: Gian's Resume is "not uploaded" again (his only Resume files were the retest uploads).

## Verified (this session)
- Dry run after apply: every count 0.
- Search of every text column (not audit_log): no RETEST, "Test New" or "Test Student" left; the 4 sign-in accounts are gone.
- Local production build (same database), as Maria and the admin: dashboard, students, reports, checklist, grade sheet, settings, companies, MOA, postings and accounts contain none of the names.
- `npx playwright test coordinator-proofs.spec.ts settings.spec.ts`: 10 passed (incl. PRE-9, the student downloads the blank form).

## Follow-up the same day (aike's OK)
- Deleted the 11 older October "(test)" rows by SQL: 10 notifications (5 about the deleted Laguna Tech company and letter END-2026-0003, 3 "Orientation on Friday (test)", 1 "Please visit Gian this week (test).", 1 to Elle about her declined request) and Elle's declined request with the remark "Company has no MOA yet (test).".
- Search of every text column afterwards: only the one old message row remains (messages are turned off, nobody sees it; kept on purpose).

## Not done
- The live site itself was not opened after the change (same database, so it shows the same data).
