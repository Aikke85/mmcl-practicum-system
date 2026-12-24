# Practicum Coordinator walk to the baseline, 2026-12-11 (PLT-4)

Overnight session, 2026-12-11, under aike's free rein until Fri 06:00. The method is the admin walk's (the baseline in `docs/superpowers/plans/2026-12-10-walk-baseline.md`):
- each coordinator form, the normal path first;
- then the refusals, with the browser checks removed so the server's own check answers;
- then ids forged from another program (BSCS), checking afterwards in the database that the other program's row did not change.

It ran on a production build (`next start`, localhost:3000) against the dev database, which is also the live site's database. Claude signed in as the coordinator demo account (`2099mcoordinator@live.mcl.edu.ph`, BSIT, localhost) and announced it. The walk ran in the Playwright browser (`tests/e2e/walkthrough-coord2.spec.ts`, a temporary untracked spec).

The walk ran once on the build before the fixes, to record what the coordinator saw, and once on the fixed build.

The double-click and settle checks of the 2026-12-09 walk (`2026-12-09-coordinator-walkthrough.md`) were not repeated.

Test data:
- the students `2099test.walkthrough-co1…co9@live.mcl.edu.ph` (BSIT);
- the section "WTCO-1";
- one pending upload and one endorsement request put in by SQL for the test student only;
- the announcement "WTCO announcement (test)" and the Checklist "Form:" notices, sent to the two BSIT demo advisers.

All of it was deleted by the walk's cleanup. Afterwards: 49 users, `endorsement_counter` 2026 still 25. No letter was issued.

## Summary

| # | Form | What was tested | Result before the fixes |
|---|---|---|---|
| A | Accounts and import | Blank name, email without @, 3-character password, forged role admin, forged section, 3,000-character name, the demo student's email, 3,000-character student number, create, the same student number, reset to 3 characters, reset and deactivate another program's student (forged id); import with nothing, a line without an email, an unknown section, a short password, a 3,000-character name, one student, the same again | **C1**, **C2**; the rest refused in plain words, the other program's account untouched |
| B | Placement | Forged status and OJT type, end before start, 2026-02-31, "next week", hours 0 / 5001 / 300.5, a 3,000-character position, another program's adviser, a company that does not exist, a company id that is not a uuid, a supervisor without a company, a forged section, another program's placement, a normal save | **C3**, **C4** |
| C | Checklist ticks and scans | Another program's step, a document step, a step that does not exist, a step on another program's student, tick, tick again (one row), a .txt scan, a PDF scan, untick (removes the scan) | All correct |
| D | Reviewing an upload | Return without remarks, forged decision, 3,000-character remarks, another student's upload (forged id), approve, approve again | **C5**; the other student's upload untouched |
| E | Endorsement requests | Decline without a reason, forged decision, a 3,000-character reason, another student's accepted request (forged), decline, decline again | **C6**; letter counter untouched |
| F | Grade and presentation | Score −1 and 101, a presentation time that is not a time, 5,000-character comments, 1,500-character notes, 30-character grade, a grade with documents missing (locked), presentation only; grade sheet with another program's student (forged) | **C7**; the other program's grade untouched |
| G | Adviser assignment | No student ticked, another program's adviser, another program's student | All refused |
| H | Announcements | Blank title, forged audience, 300-character title, 3,000-character message, a normal send to the advisers | **C8** |
| I | Sections | Blank, 60 characters, add, the same name in lower case, rename another program's section (forged) | All refused; BSCS-4A unchanged |
| J | Checklist Send | Forged audience, an item without a form, another program's item, a 900-character note, a normal send | **C9** |
| K | Qualified mark | Another program's student (forged) | Refused, unchanged |

## Findings

| # | What the coordinator saw | Fix |
|---|---|---|
| C1 | An email without @ showed the sign-in service's own text: "Unable to validate email address: invalid format". | `emailProblem` (`lib/settings-rules.ts`) in `createAccount` and in each import line: "Enter an email address like name@live.mcl.edu.ph." |
| C2 | A 3,000-character name and a 3,000-character student number were saved as accounts, and so was a 3,000-character name through import (the boxes stop at 150 and 40). | `createAccount` checks name 150, email 200, student number 40 and position 100; import reports the line instead. |
| C3 | The database's text on the placement form: `date/time field value out of range: "2026-02-31"`, `invalid input syntax for type date: "next week"`, `invalid input syntax for type integer: "300.5"`, the foreign key name for a company that does not exist, `invalid input syntax for type uuid`. | `updatePlacement`: "Enter real dates for the start and end, like 2026-12-01.", "Required hours must be a whole number from 1 to 5000 …", "That company is not on the list. Choose another." |
| C4 | A 3,000-character position was saved (the box stops at 150). | Refused: "Position must be 150 characters or fewer." |
| C5 | 3,000-character return remarks were saved and sent to the student (the box stops at 1,000). | `reviewSubmission` refuses over 1,000. |
| C6 | A 3,000-character decline reason was saved and sent to the student (the box stops at 500). | `decideEndorsement` refuses over 500, before issuing or declining. |
| C7 | An impossible presentation time showed `Could not save: date/time field value out of range`; 5,000-character presentation comments were saved (the box stops at 4,000). | `encodeGrade`: "Enter the presentation date and time, like 2026-12-05 10:00." and limits on the grade (20), comments (4,000) and notes (1,000), all checked before anything is saved. |
| C8 | A 300-character title and a 3,000-character message were sent as announcements (the boxes stop at 150 and 2,000). | `broadcast` refuses them with the limit named. |
| C9 | A 900-character note was sent with a Checklist form (the box stops at 500). | `sendStageTemplate` and `sendAdviserForm` refuse over 500. |

## Checks

- **Before the fixes:** the walk passed on the old build, 8.0 min (log kept in the session scratchpad only).
- **Unit tests:** `tests/coordinator-walk-rules.test.ts` (3 tests); `npm test` 140/140.
- **Lint and build:** `npm run lint` 0 errors; `npm run build` passed.
- **Re-run on the fixed build:** passed, 7.5 min.
  - Every finding answered with the message in the Fix column.
  - The normal paths still worked: create, import one, placement save, approve, decline, presentation, send.
  - Forged rows of the other program were unchanged; 49 users after cleanup; the counter still 25.

- **E2E suite on this build:** 301/301 passed (48.7 min).

The UI changes made the same night (field labels, hints, banners) are in the next commit and in the overnight report (`2026-12-11-overnight-report.md`).
