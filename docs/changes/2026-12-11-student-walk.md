# Student Intern walk to the baseline, 2026-12-11 (PLT-4)

Overnight session, 2026-12-10 to 2026-12-11, under aike's free rein until Fri 06:00 ("going over each user one at a time with function testing one at a time end to end"). The method is the admin walk's (`2026-12-10-admin-hand-walk.md`, the baseline in `docs/superpowers/plans/2026-12-10-walk-baseline.md`):
- each student function in turn, the normal path first;
- then the refusals, with the browser checks removed or the form edited, so the server's own check answers;
- the database is checked after each refusal.

It ran on a production build (`next start`, localhost:3000) against the dev database, which is also the live site's database. Claude signed in as the coordinator demo account (`2099mcoordinator@live.mcl.edu.ph`, localhost) to create the test student through Accounts, then as that student (temporary password made by the spec, never printed); both were announced. The walk ran in the Playwright browser (`tests/e2e/walkthrough-student.spec.ts`, a temporary untracked spec).

Test data:
- the student `2099test.walkthrough-stu1@live.mcl.edu.ph` ("Walkthrough Student One (test)", BSIT, 2099-9920), placed by SQL at NorthPeak with Prof. Ramon and the NorthPeak supervisor from Dec 1, 2026 to Mar 31, 2027;
- the proposed company "WTSTU Other Company (test)".

The notices the walk sent to the demo staff (22 to 29 a run) were deleted by the cleanup. The cleanup was verified afterwards: 49 users, no walk rows, no WT companies, `endorsement_counter` 2026 still 25.

## Summary

| # | Function | What was tested | Result |
|---|---|---|---|
| 1 | Profile | Save, then save 2 and 3 times in a row (button comes back in 3 s each time), a 5,000-character phone, a forged section field | **S2**; forged section ignored |
| 2 | Skill assessment | One item unanswered, answers 2.5 / 0 / 6 / "abc", full answers twice (lands on Companies, 13 items) | **S1** |
| 3 | Endorsement requests | No company, no recipient, forged company id, an id that is not a uuid, other company without a name or with 201 characters, 151-character recipient, 3 requests, the limit (button disabled; forced past it the server refuses: "at most 3 open"), the same company again, the other company in lower case, withdraw ×3, withdraw the same twice, withdraw another student's (forged) | All refused in plain words and typed input kept; the other student's request untouched |
| 4 | Uploads | No file, .txt, text named .pdf, 4.5 MB (browser stops it; forced past, the server refuses), another program's requirement, a step without a file, a bogus id, a locked phase (Liability Waiver), real PDFs, again while pending, open my own (200 application/pdf), open another student's (403) | All correct |
| 5 | Time record and journal | Before placement, no date, not a date, 2026-02-31, future date, before the training start, out before in, a 30-minute day, a time that is not a time, only time in, three saves in a row (one row per day), change a day the supervisor approved; journal blank, 19 and 8,001 characters, future week, week before the training start, 2026-02-31, a Wednesday, the same week twice, a week the adviser acknowledged | **S3**, **S4**, **S5**; the rest correct, and typed input kept |
| 6 | Rating the company | One item unanswered, 3.5 / 0 / 6, a 5,000-character comment, full rating, update twice | **S1**, **S6** |
| 7 | Menu and access | Dashboard, every menu page (200), Mark all read twice, coordinator, adviser, supervisor and Messages pages (sent back with a plain message), another student's letter (404), staff exports (403) | All correct |

## Findings

| # | What the student saw | Fix |
|---|---|---|
| S1 | An answer of 2.5 in the skill assessment, and a rating of 3.5 for the company, were saved (the radio buttons only offer 1 to 5). | `submitAssessment` and `submitHostEvaluation` take whole numbers only: "Each answer is a whole number from 1 to 5." The company supervisor's performance rating uses the same form, so `submitPerformanceEvaluation` got the same check. |
| S2 | A 5,000-character phone number was saved (the box stops at 40). | `saveStudentProfile` checks phone (40), address (300) and guardian (300): "Phone number must be 40 characters or fewer." |
| S3 | A journal for the week of Nov 16 was accepted for training that starts Dec 1. | `submitJournal` refuses a week that ends before the training start or starts after its end: "That week ends before your training start, Dec 1, 2026". |
| S4 | The journal date 2026-02-31 showed the database's text ("date/time field value out of range"). On the time record the same date showed "must be on or after your training start", which is the wrong reason. | `lib/schemas.ts` `isRealDate`: "Enter a real date, like 2026-12-01" on both forms. |
| S5 | A Wednesday was saved as a week start, making a second journal for a week that overlaps the Monday one. All 307 existing journals start on a Monday. | The form asks for the Monday; any other day now counts as that week's Monday (`mondayOf`), and the message names the week: "Journal for the week of Nov 30, 2026 submitted." |
| S6 | A 5,000-character comment on the company rating was saved (the box stops at 4,000). | Refused on the server with "Comments must be 4,000 characters or fewer.", for the student and the company supervisor (same form). |

Also from this walk: form field borders were darkened from #DDE2EA (1.30:1 against white) to #7A8598 (3.73:1), with #5C677A on hover. Both changes are in `components/ui/Form.tsx` and the file picker, so field outlines meet the 3:1 WCAG asks for (finding from the UI review, `docs/design/2026-12-11-ui-proposals.md`).

## Checks

- **Re-run on the fixed build:** passed (10.0 min). Every finding answered as in the Fix column; the database showed no row for each refusal.
- **Unit tests:** `tests/student-walk-rules.test.ts` (3 tests); `npm test` 137/137.
- **Lint and build:** `npm run lint` 0 errors (1 old warning); `npm run build` passed.
- **Not covered:** reporting the company's answer to an issued letter, because it needs an issued letter, which moves the letter counter. The lifecycle e2e covers it.
