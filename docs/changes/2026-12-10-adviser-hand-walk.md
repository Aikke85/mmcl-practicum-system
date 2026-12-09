# Practicum Adviser hand walk, 2026-12-10 (PLT-4)

Night of 2026-12-09 to 12-10, under aike's overnight permission (test, fix, commit and push until Thu 06:00). Same method as the coordinator walk (`2026-12-09-coordinator-hand-walk.md`): each adviser function by hand in the browser pane, one at a time, on a production build (`next start`, localhost:3000) against the dev database, which is also the live site's database. Sign-ins were done by Claude and announced each time (adviser Prof. Ramon, the coordinator, the supervisor Ana Reyes and the test student).

Test data: one throwaway student, "Walkthrough Adviser Student 6 (test)", 2099-9908, `2099test.walkthrough-adv6@live.mcl.edu.ph`, created on the coordinator's Accounts page, then placed by SQL at NorthPeak with Prof. Ramon and Ana Reyes (Deployed, Dec 1, 2026 to Mar 31, 2027, 200 h: test values for this placement only). One journal week (Nov 30) was inserted already approved by the supervisor; the week of Dec 7 went through the real chain (student submits, supervisor approves, adviser reviews), handoff gap 2.

## Summary

| # | Function | What was tested | Result | Fix (commit) | Re-tested |
|---|---|---|---|---|---|
| 1 | Dashboard | Counts (advisees, journals to review, visited, evaluated); each row opens the student; notices | Works. Counts match the student pages | — | — |
| 2 | Journal review | Acknowledge; return with a remark; return without a remark; forged Acknowledge on a week the supervisor hasn't approved; stale second review; forged review of another adviser's student | Works; every refusal holds on the server | — | — |
| 3 | Journal notices | Who is told, and when, along student → supervisor → adviser | **A4, A5** | Fixed (see below) | Yes, full chain again |
| 4 | Company visits | Future date; fake PDF proof; real PNG proof and its download; typed text kept after a refusal | **A6** (future date accepted), **A7** (file picker hid Word files) | Fixed (see below) | Yes |
| 5 | P/F/C evaluation | Forged value "A"; C with notes; the confirm question; saved values shown, button becomes Update | Works | — | — |
| 6 | Announcements | Blank title (browser check removed); real send to the 4 advisees with its confirm | Works; sent to exactly the 4 advisees. Deleted right after | — | — |
| 7 | Visit Logs page and map | Pin, "Visited" mark, the log table | Works (showed the 2099 visit before A6) | — | — |
| 8 | Forms | Adviser forms (empty, as set for the demo); student blank form download | Works; real PDF | — | — |
| 9 | Profile, menu | Every menu link opens (200) | Works | — | — |
| 10 | Student's view | The returned week with the adviser's remark and a Fix button; resubmitting resets the supervisor review | Works | — | — |

## Findings

| # | What the adviser sees | Status |
|---|---|---|
| A4 | When a student with a company supervisor submits a week, the adviser gets "… submitted a weekly journal" at once, but can't act on it yet (the supervisor approves first). When the supervisor approves, the adviser is told nothing, so the week waits unseen. | Fixed 2026-12-10: the adviser is told when the supervisor approves ("…'s weekly journal is ready for your review", week in the body, link to that week). Without a supervisor, the old notice at submission stays. `app/hte/actions.ts` `verifyJournal`, `app/student/actions.ts` `submitJournal`. |
| A5 | The student's notice "Your weekly journal was acknowledged/returned" doesn't say which week. | Fixed 2026-12-10: "Your journal for the week of Dec 7, 2026 was acknowledged" (or returned, remark in the body). `app/faculty/actions.ts` `reviewJournal`. |
| A6 | A visit dated Jan 1, 2099 was saved, and the student counted as Visited on the dashboard and the map. | Fixed 2026-12-10: the server refuses a date after today (Manila) with "The visit date can't be in the future. Log the visit after it happens."; the date picker stops at today. Same rule as the time record and the journal. |
| A7 | The proof picker offered only PDF, JPG and PNG, while the server accepts Word files and its error message names them. | Fixed 2026-12-10: the picker and its hint include Word files (.doc, .docx). |

Seen in passing, not adviser pages (for the supervisor walk): the supervisor's "Your supervisor rejected a weekly journal" notice doesn't name the week either.

## Fixes re-tested (production build rebuilt after the fixes)

- **A6:** a forged visit dated Dec 11 (picker limit removed) was refused with the new message; the picker's `max` is today; a visit dated today (Dec 10, online) was saved.
- **A7:** the picker's `accept` is `.pdf,.jpg,.jpeg,.png,.doc,.docx`, hint "Photo, screenshot, PDF or Word file."
- **A4:** the student resubmitted the returned week: only the supervisor was notified. The supervisor approved: the adviser got "…'s weekly journal is ready for your review", body "Week of Dec 7, 2026"; on the adviser's dashboard its link opened the student's page at that week; "Journals to review" showed 1.
- **A5:** the adviser acknowledged the week: the student got "Your journal for the week of Dec 7, 2026 was acknowledged".

## Checks

- `npm run build` OK, `npm run lint` 0 errors (1 old warning), `npm test` 123/123, after the fixes.
- E2E on the fixed build: `review-proofs`, `lifecycle`, `access`: 57 passed (12.0 min).

## Cleanup

- The walk's announcement (ADV-WALK-TEST) was deleted right after it was sent, with its notices to Bea, Elle and Gian.
- `npm run backup` first (`../backups`, 2026-12-10). `scripts/cleanup-test-data.mjs`: added the test student's email. Dry run: 1 account, its placement and 10 notifications (the walk's notices to Prof. Ramon, Ana Reyes, the coordinator and the admin, and the student's own). Applied; journals and visits went with the placement. Dry run after: 0.
- The test placement's visit proof file (1, the PNG) was removed from the `documents` bucket by a one-off script (not kept); the script does not remove visit proofs.
- Checked after (read-only): no test users (49 users), no announcement, no notice from the walk, Prof. Ramon has no new notices, `endorsement_counter` 2026 = 25. `audit_log` rows are kept.
