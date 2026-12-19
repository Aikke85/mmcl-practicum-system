# Company Supervisor hand walk, 2026-12-10 (PLT-4)

Day session, 2026-12-10, on aike's go ("continue the test and fix with the company supervisor"; removing `app/hte/loading.tsx` and sending notices to demo accounts, deleted right after, both approved by aike in this session). Same method as the adviser walk (`2026-12-10-adviser-hand-walk.md`): each supervisor function by hand in the browser pane, one at a time, on a production build (`next start`, localhost:3000) against the dev database, which is also the live site's database. Sign-ins were done by Claude and announced each time (the coordinator, the supervisor Ana Reyes, the test student).

Test data: one throwaway student, "Walkthrough Supervisor Student (test)", 2099-9909, `2099test.walkthrough-hte1@live.mcl.edu.ph`, created on the coordinator's Accounts page (which also creates its pending placement), then placed by SQL at NorthPeak with Ana Reyes and Prof. Ramon (Deployed, Dec 1, 2026 to Mar 31, 2027, 200 h: test values for this placement only). Seven pending days (Dec 1 to 4, 7 to 9, 8 h each) and one submitted week (Nov 30) were inserted; the rejected week then went through the real chain (supervisor rejects, student fixes and sends again, supervisor approves, adviser is told).

## Summary

| # | Function | What was tested | Result | Fix | Re-tested |
|---|---|---|---|---|---|
| 1 | Dashboard | Counts per trainee (hours, to review, late/absent, acceptance, evaluation); notices | Works (8 to review = 7 days + 1 week). "Mark all read" froze: **H1** | H1 | Yes |
| 2 | Confirm acceptance | Confirm with its question; who is told and how | Works; notice wording and missing links: **H3** | H3 | Yes |
| 3 | Day review | Approve; a second approve in a row; reject without a reason; reject with a reason; Undo; Approve all (with its question); forged review of another supervisor's trainee | Works, every refusal holds on the server; the second action in a row froze: **H1** | H1 | Yes, three actions in a row |
| 4 | Journal review | Reject without a reason (refused); reject with a reason; student fixes and sends again; approve; a week the adviser already closed | Works; the student's notice doesn't name the week: **H2**. A closed week shows "closed" and no buttons (server guard read in the code, not forged) | H2 | Yes |
| 5 | Attendance | Future date; late on a day with no time record; absent on a day with no record (0-hour day); typed values kept after a refusal | Works; the date picker offered future days: **H4** | H4 | Yes |
| 6 | Performance evaluation | One item unrated (browser check removed: server refuses); real submit, average, saved values, Update | Works (average 4.43); notices had no link: **H3** | H3 | Yes |
| 7 | Announcements | Blank title (browser check removed); forged recipient (another supervisor's trainee); real send to all trainees | Works; sent to exactly 2 trainees (Gian and the test student). Deleted right after | — | — |
| 8 | Access, menu | Another supervisor's trainee page; Dashboard, Announcements, Profile, FAQ | 404 for the other trainee; every menu page 200 | — | — |

## Findings

| # | What the supervisor (or the person told) sees | Status |
|---|---|---|
| H1 | On a trainee's page, a second action in a row (approve a day, record attendance) left the button on "Saving…" for 16 s and more; "Mark all read" on the dashboard stayed on "Marking…" even as the first action. The change was saved; only a reload showed it. Same cause as student finding 3, coordinator lead a and adviser A1: `app/hte/loading.tsx`. | Fixed 2026-12-10: `app/hte/loading.tsx` removed (aike's OK); `tests/hte-no-route-loading.test.ts` keeps it out. Side effect: another supervisor's trainee page now answers with a real 404 status (it was 200 with the 404 text). |
| H2 | The student's notice "Your supervisor rejected a weekly journal" doesn't say which week (like A5). | Fixed 2026-12-10: "Your supervisor rejected your journal for the week of Nov 30, 2026", reason in the body. `app/hte/actions.ts` `verifyJournal`. |
| H3 | Confirm acceptance told the student "HTE confirmed the acceptance of Walkthrough Supervisor Student (test)" (their own name, the old term "HTE"); the adviser, coordinator and admin got the same title. The acceptance and performance evaluation notices had no link, so staff had to look for the student. | Fixed 2026-12-10: the student gets "NorthPeak Software Solutions confirmed your acceptance" (link to the dashboard); staff get "NorthPeak Software Solutions confirmed the acceptance of …"; both notices link the adviser to `/faculty/students/<placement>` and the coordinator and admin to `/coordinator/students/<placement>`. `app/hte/actions.ts` `confirmAcceptance`, `submitPerformanceEvaluation`. `tests/e2e/acceptance.spec.ts` now deletes its notices by the new titles. |
| H4 | The attendance date picker offered future days; the server refuses them ("You can't mark a day that hasn't happened yet."). | Fixed 2026-12-10: the picker stops at today (Manila), like the adviser's visit date (A6). `app/hte/trainees/[id]/page.tsx`. |

Seen, not changed (for aike):
- After the supervisor undoes a rejection, the student keeps the earlier "Your time record for Dec 3, 2026 was rejected" notice although the day is waiting again (the same holds for a journal). Notices are a history, so this was left as is.
- A forged action on another supervisor's trainee is refused, but the redirect lands on that trainee's address, so the supervisor sees the 404 page rather than the message. Only reachable by editing the form.

## Fixes re-tested (production build rebuilt after the fixes)

- **H1:** on a fresh page, approve Dec 7, approve Dec 8, reject the journal week and update the evaluation, four actions in a row: each settled with its message (hours 40 then 48), no "Saving…". "Mark all read" with 7 unread: settled, 0 unread, button gone.
- **H2:** the student's notice read "Your supervisor rejected your journal for the week of Nov 30, 2026", body "Retest H2: please add more detail."
- **H3:** after Confirm acceptance: student "NorthPeak Software Solutions confirmed your acceptance" (`/student`); Prof. Ramon, the coordinator and the admin "NorthPeak Software Solutions confirmed the acceptance of Walkthrough Supervisor Student (test)" with their own links. Update evaluation: the three staff notices carry the same links.
- **H4:** the picker's `max` is 2026-12-10 (today).

## Checks

- `npm run build` OK, `npm run lint` 0 errors (1 old warning), `npm test` 124/124 (with the new `hte-no-route-loading` test), after the fixes.
- E2E on the fixed build (acceptance, review-proofs, role-gaps, access, forms, lifecycle): 68/69. The one failure was DUR-7 in `review-proofs`: it typed a 2099 date to reach the server's "hasn't happened yet" refusal, and the new picker limit (H4) stopped it in the browser. The test now checks the picker's `max` is today (Manila) and then removes it to reach the server's check; `review-proofs` re-run 3/3.
- `npx tsc --noEmit`: two errors in `tests/demo-data.test.ts` (`'gabriel' is possibly 'undefined'`), a file this change doesn't touch; left as is. ESLint on the three edited test files: clean.

## Cleanup

- `npm run backup` before (120 files in the documents bucket, 4 dated backups kept).
- `npm run cleanup-test-data` dry run, then `-- --apply`, then a dry run showing 0 test accounts, 0 placements, 0 notices.
- Six walk notices from the first build had no link and no test account, so the script missed them ("HTE confirmed the acceptance of …" and "Performance evaluation submitted for …" to Prof. Ramon, the coordinator and the admin); deleted by id. No notice created after the walk started is left.
- The walk's announcement and its two notices were deleted right after the send. Ana Reyes' seven earlier notices were set back to unread after each "Mark all read" test; one of them was the walk's own and went with the cleanup, so six remain unread as before.
- `endorsement_counter` 2026 still 25 (no letter issued). No files were uploaded.
