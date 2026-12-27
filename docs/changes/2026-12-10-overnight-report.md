# Overnight report, 2026-12-09 22:00 to 12-10 (PLT-4)

Testing and fixing of the Practicum Coordinator and the Practicum Adviser, under aike's permission (until Thu 2026-12-10 06:00). The adviser work ran in this same session: the app refused to start a separate session while the overnight wake-up job was active. Details: `2026-12-09-coordinator-hand-walk.md`, `2026-12-10-adviser-hand-walk.md`.

## What was tested

| Role | What | How | Result |
|---|---|---|---|
| Coordinator | All 11 functions (account, qualified mark, endorsement and letter, documents, placement, steps and scans, sections, grade sheet and grade, reports, CSV import, Checklist) | By hand, production build | 8 findings (C1–C8), all fixed 2026-12-09 |
| Coordinator | The whole e2e suite after the fixes | Playwright, 301 tests | **301/301 passed** |
| Coordinator | Data left behind by the suite | SQL after the run | 2 specs left notices on demo accounts → fixed |
| Adviser | Dashboard counts and notices | By hand | Works |
| Adviser | Journal review: acknowledge, return, refusals, forged requests | By hand, real chain student → supervisor → adviser | Works; 2 findings on notices (A4, A5) |
| Adviser | Company visits: dates, proof files, download | By hand | 2 findings (A6, A7) |
| Adviser | P/F/C evaluation, announcements, visit logs and map, forms, profile, menu | By hand | Works |
| Adviser | e2e specs for journals, visits and access, after the fixes | Playwright, 57 tests | **57/57 passed** |

## What was fixed

| # | Problem (what a user saw) | Fix | Commit | Re-tested |
|---|---|---|---|---|
| C1–C8 | Coordinator findings (raw duplicate-key message, letter wrapping, lost form input, no confirm before deleting a scan, missing page message, silent grade removal, lost import lines, old test notices) | See the coordinator record | `8abb7ea` | By hand + e2e 301/301 |
| E1 | The map and grade-sheet tests left "adviser assigned" and "grade removed" notices on demo accounts each run | The two specs delete their own notices; the 4 left were deleted | `760e59f` | Specs re-run 17/17, 0 notices left |
| A4 | The adviser was told about a journal week before they could act on it, and not told when it became their turn | Told when the supervisor approves the week, with a link to it | `a594213` | By hand, full chain |
| A5 | The student's "journal acknowledged/returned" notice didn't say which week | The notice names the week | `a594213` | By hand |
| A6 | A visit dated 2099 was saved and counted as "Visited" | Future dates refused; picker stops at today | `a594213` | By hand |
| A7 | The proof picker hid Word files that the server accepts | Picker and hint include Word | `a594213` | By hand |

## Checks and cleanup

| Item | Result |
|---|---|
| `npm run build` / `lint` / `npm test` | OK / 0 errors / 123 of 123 |
| Test data | Backup taken; test accounts, notices, announcement and proof file removed; 49 users; letter counter 25 |
| Pushed to `feature/coordinator` | `760e59f`, `a594213`, and the handoff |

## Needs aike

| Item |
|---|
| Check the Vercel deployment of the overnight pushes. |
| Supervisor walk next: its "journal rejected" notice also doesn't name the week (same as A5). |
| Before the defense: upload the 7 missing blank forms and the adviser forms. |
