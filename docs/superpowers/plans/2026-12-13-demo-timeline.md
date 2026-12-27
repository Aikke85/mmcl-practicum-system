# Demo data in time order (PLT-3, for the PLT-4 walkthrough)

aike, 2026-12-13: "change all the data so it makes sense when we do the walkthrough"; Gian mid-training (option A, Claude's pick, aike's go).
Anchor: the day the scripts run (today, Manila). Synthetic data only (A5). Phases run in order (CLAUDE.md section 16).

## What is wrong now (read from practicum-dev, 2026-12-13)
1. Gian: training "ended" 2026-11-27 but still deployed, 87.5 of 300 h, time records stop 2026-08-31, pre steps approved 2026-12-12 (after he started), no deployment steps, a host and a performance evaluation while still training.
2. The 11 deployed demo students already have 484-604 h but end 2027-01-15.
3. Every pre and deployment step is dated the student's first company day; journals are "submitted" on the Monday the week starts.
4. Notices (all roles): dates and links do not match the records; the seed staff hold about 70 unread test leftovers (duplicates).
5. Elle holds two letters while her intent form is returned; Carlo is pending yet has company dates, a time record and a journal.

## Fix
- `scripts/demo-data-plan.mjs`: a `timeline` per student, in order: qualified → pre steps → letter → company answer → acceptance → adviser → training (time records, journals submitted on Friday, reviewed the next week; anything due today or later stays pending) → visits → evaluations and presentation → grade. Deployed: start 2026-10-05/12/19, so 280-400 h by today, end 2027-01-15. Finished and past: training ends the day 480 h are reached.
- `scripts/demo-data.mjs` writes those dates. Rerun: `--remove` then `--apply` (after `npm run backup`).
- New `scripts/demo-timeline.mjs` (dry run by default, `--apply` needs today's backup), after demo-data:
  1. Gian: start 2026-10-19, end 2027-01-15, 480 h; pre steps in Aug-Sep, letter 2026-09-28, acceptance 2026-10-12, deployment steps before the start, time records and journals to last week, one visit; his evaluations removed.
  2. Bea and Elle (endorsed): pre steps approved before their letters. Carlo (pending): company dates, time record and journal removed.
  3. Letters renumbered END-2026-0001… in issue order; the counter set to the last number.
  4. Every notice rebuilt from the records, with the app's own titles and links, dated at the event; the last 7 days unread.
- Tests: `tests/demo-data.test.ts` checks the order (every date before the next step's, nothing after today, deployed below 480 h, finished at 480 h or more).

## Checks
`npm test`, the dry runs, then the live site: Gian's Home, bell, reports; the coordinator, adviser and supervisor bells.
