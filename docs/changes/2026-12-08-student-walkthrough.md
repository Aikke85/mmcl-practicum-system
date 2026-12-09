# Student walkthrough, 2026-12-08 (PLT-4)

One throwaway synthetic student (student number 2099-9901), walked through every student function in order on the production build (`npm start`) against the dev database. Its rows were deleted at the end (2026-12-09), after a backup, on aike's OK (see Cleanup).

## Findings

| # | What the student sees | Status |
|---|---|---|
| 1 | Companies said "you're Working, they ask Working" for a 2.5 average (word rounded up, match compares exactly). | Fixed, commit cff9f0c (`levelWord`, tests/level-word.test.ts) |
| 2 | After a refused endorsement request the company box showed "Choose a company" but the hidden value kept the old company. | Fixed, commit 7ecaa0a (EndorsementForm select uses defaultValue + key) |
| 3 | A second withdraw right after another one, or "Mark all read" on the dashboard, leaves the button on "Saving…" and the page never updates (the change is saved). | Fixed (2026-12-09): removed `app/student/loading.tsx`, guarded by tests/student-no-route-loading.test.ts. Trade-off below; other roles likely affected (not tested). |

## Finding 3: page stuck on "Saving…" after an action that refreshes the same page

- **Repro:** on `/student/endorsements` with two open requests, withdraw one (works, address becomes `?ok=Request+withdrawn.`), then the other: the button stays on "Saving…". Also "Mark all read" on `/student`. In every case the database change is saved and a reload shows it.
- **Experiments (2026-12-09, production build, one variable at a time):**
  - "Mark all read" from `/student` (action returns to the same address): stuck 4 of 4. From `/student?probe=1` (returns to a different address): worked.
  - Profile save twice (also returns to the same address): worked 2 of 2. So "same address" alone is not the cause; the profile page is fast and its data comes back in one piece.
  - DevTools: the stuck response arrives complete (303, gzip, 23,663 bytes in 10 chunks, ends in about 2 s) and holds the new page ("All caught up"). No error in the console or server log. When the test tool handed the same response over in one piece, the page updated.
  - Tried as fixes, did not help: `revalidatePath` before the redirect; refreshing without any redirect.
  - Without `app/student/loading.tsx` (the student portal's loading placeholder): "Mark all read" worked 2 of 2 and withdraw twice worked. The file restored, the same withdraw script stuck again (control). Removed again: withdraw twice, "Mark all read" and navigation all work.
- **Cause, as far as verified:** the route-level loading boundary stops Next.js 15.5 from applying the page data an action streams back for the page already open. Why, inside Next.js, is not verified (the node_modules folder could not be read in this session).
- **Fix:** `app/student/loading.tsx` removed; `tests/student-no-route-loading.test.ts` fails if it comes back.
- **Trade-off for aike to decide:** moving between student pages no longer shows the grey placeholder; the old page stays until the new one is ready (about 3.5 s on the dev database). If that feels unresponsive, a follow-up can add a small "loading" sign on the nav links instead (Next.js `useLinkStatus`). Not done here.
- **Other roles:** coordinator, adviser, supervisor, FAQ and messages pages each have their own `loading.tsx`, so their "Mark all read" and repeated actions are likely affected. Not tested; noted for their walkthroughs.
- **Not re-tested after the fix:** two endorsement requests in a row (the test student is placed, so the request form is hidden).

## Functions tested so far

Account creation by the coordinator, sign-in, dashboard, profile save and reload, skill assessment (validation, save, reload), companies (list, MOA filter, search, postings filter, map popup), endorsement request (validation, limit of 3 open), withdraw (cancel and confirm), re-request after withdraw.

Report the company's answer (first time "accepted" was saved in any test): the coordinator issued Bayside (END-2026-0026; reset the 2026 counter to 25 at cleanup); the student saw "Letter issued" and the letter (right reference, recipient, company, student, program); "Yes, accepted" asked for confirmation, then set the request to accepted with `answered_at`, set the placement's company to Bayside, notified 2 staff, wrote 1 audit entry; the page said "You're placed at Bayside Cloud Works" and hid the request form.

Requirements: checklist of 8 in three phases, later phases locked with "Opens after your … documents are approved"; blank form downloads as a real PDF with its file name (signed-out request: 401); a text file named .pdf is refused ("Upload a PDF, JPG, PNG, or Word file."); a 5 MB file is refused ("Files must be 4 MB or smaller."); a real PDF uploads as "Waiting for review", stored as `.bin` (224 bytes for 193: IV plus padded ciphertext) with its HMAC, and "View file" returns the original bytes (signed-out request: redirected). Coordinator approved the Intent Form and returned the Resume with a remark: the student saw it under "Returned to you" with the remark, re-uploaded (v2, "Earlier versions (1)"); after approval 2 of 8, Deployment opened, Evaluation still locked.

Time record and journal (the coordinator first set the throwaway placement to Deployed, adviser Prof. Ramon, supervisor Lorna, Dec 1, 2026 to Mar 31, 2027, required hours 200 as a test value for this placement only): refused with clear messages: empty day, a 30-minute day, a future date sent past the browser's limit, a date before the training start, changing an approved day, an empty journal. 08:00 to 17:00 saved as 8 h and 09:00 to 13:00 as 3 h (1-hour lunch off). Supervisor: reject without a reason refused; Dec 4 rejected with a reason, Dec 7 approved (database checked). Student: "8 of 200 hours approved (4%)", the reason and a Fix link on Dec 4; Fix filled the form, 09:00 to 12:00 saved as 2 h and back to waiting. Journal: adviser returned it with a remark; the student saw "Returned by adviser" with the remark and Fix, which filled the week and text; resubmitting reset it to "Waiting for supervisor". After supervisor approval and adviser acknowledgement: "10 of 200 hours approved (5%)", journal "Approved".

Rate your company: opens once Deployed; 6 questions; an incomplete rating sent past the browser check is refused ("Rate every item from 1 to 5."); a full rating is saved, the answers stay filled in and the button becomes "Update my rating"; updating replaces it (one row, new average).

Final grade: the coordinator's grade field was disabled with the 6 missing documents listed. The student uploaded and the coordinator approved the other 6 documents (8 of 8), the field unlocked, and the grade "TEST" was saved (the grading scale is unconfirmed, matrix E-2). The student's dashboard shows "Final grade: TEST". The student has 16 notifications, one per event in order (letter ready, each document approved or returned, Deployed, adviser assigned, day rejected, journal returned and acknowledged, grade encoded).
- **Not tested here:** the server refusing a grade sent while documents are missing. My forced submit was cancelled by the Save confirmation dialog (the script dismissed it), so nothing reached the server; the documents are now approved. The rule itself is in `lib/grade-rules.ts` with unit tests.

Notifications: listed newest first on the dashboard ("From your school"), with Manila dates; "Mark all read" marked all 16 read (bell shows none after a reload) but the button stuck (finding 3). FAQ opens.
- **Not tested:** announcements. Posting one as coordinator or adviser would also notify the demo students used for the defense.

## Cleanup (2026-12-09)

- `npm run backup` first (`../backups/2026-12-09`).
- `scripts/cleanup-test-data.mjs`: added the test student's email to its list, and it now leaves the Practicum Intent Form's blank form alone when there is no RETEST form to replace (before, every run re-uploaded the sample). Dry run listed 1 account, 1 placement, 9+ uploads, 1 assessment, 22 notifications; applied.
- By SQL: 40 more notifications to staff named "Walkthrough Student (test)" (endorsement requests, uploads, host evaluation; their links do not name the placement, so the script missed them). The 2026 letter counter set back from 26 to 25 (END-2026-0026 was the test student's).
- Checked after: no user, sign-in account, student, placement, letter request, notification or stored file of the test student is left; the seed supervisor Lorna is kept. `audit_log` rows are kept, as in the 2026-12-08 cleanup.
- The test upload files in `.playwright-mcp/` (scratch) were removed.

## Report for aike (student walkthrough, 2026-12-08 to 12-09)

**Result:** every student function was walked from account creation to final grade on the production build. 3 student bugs were found and fixed, each committed locally with a test. **Nothing is pushed** (a push deploys live; it waits for your OK).

| Commit | What |
|---|---|
| cff9f0c | Finding 1: skill levels between two words read "between X and Y" (tests/level-word.test.ts) |
| 7ecaa0a | Finding 2: endorsement form keeps the chosen company after a refused request |
| d292e0c | Finding 3: removed `app/student/loading.tsx`, which froze same-page refreshes after an action (tests/student-no-route-loading.test.ts, lessons-learned entry) |
| (next commit) | This report, status rows, cleanup script change |

**Checks run on 2026-12-09 after the last code change:** `npm test` 117 of 117 passed; `npm run lint` 0 errors (1 old warning about an `<img>` tag); `npm run build` passed; on the production build: withdraw twice, "Mark all read", and moving between 4 student pages all worked.

**One decision for you (finding 3 trade-off):** moving between student pages no longer shows the grey placeholder; the old page stays about 3.5 s until the new one is ready. Keep it, or ask for a small loading sign on the menu links as a follow-up.

**Not tested:** announcements (posting one would notify the demo students); the server refusing a grade while documents are missing (the rule has unit tests); two endorsement requests in a row after the fix (the test student was already placed).

**For the other roles' walkthroughs (noted, not fixed):** coordinator, adviser, supervisor, FAQ and messages pages each have their own `loading.tsx`, so their "Mark all read" and repeated actions likely freeze the same way.

## Remaining student checks (2026-12-09, after the push of `be8320d`)

1. **Full browser suite** (`npm run e2e`, production build of `be8320d`, dev database): **300 passed, 3 failed, none caused by the student commits** (they touch no coordinator or grade code: `git diff --stat 458025b be8320d`). All 3 are stale test data after the 2026-12-08 demo-data changes:
   - `grade-sheet.spec.ts` "saving one changed grade…" and "a forged grade for a locked student…" expect Gian to already have a grade; F3 removed Gian's leftover grade P (DB: Gian has no `final_grade` row).
   - `access.spec.ts` "a coordinator can't tick a document step (bug B1)" posts a hardcoded placement id `2aad5b7d-…` that no longer exists, so the server answers "outside your program" before the document check. The server still refuses; the test no longer proves the document rule.
   - Coordinator-side test fixes, not done here (student-only scope). Checked after the run: no leftover grade for Gian or Bea, no UAT-TEST users.
   - F12 lines from the same run (local production build): student pages first byte about 1.9 to 2.1 s; coordinator pages first byte about 0.5 s and loaded at about 1.6 s (coordinator pages still stream their `loading.tsx` first).
2. **Two endorsement requests in a row** (throwaway student `Walkthrough Student 2 (test)`, 2099-9902, created through the coordinator's account form; temporary spec `tests/e2e/walkthrough-student.spec.ts`, untracked): request 1 and request 2 sent one after the other on the same page, each page updated with the success message and one more "Withdraw request" button (about 4 s and 6 s); then two withdrawals in a row, each page updated (about 4 s), no button left on "Saving…". DB: both requests `withdrawn`. Finding 3's fix holds for this path.
3. **Server refuses a final grade while documents are missing:** on the throwaway student's page the coordinator's disabled grade field was enabled by script, "TEST" typed, and Save sent with the confirm dialog accepted. The server answered "The final grade stays locked until every requirement is approved. Still missing: …" (all 8 listed); DB: no `final_grade` row. (The forced value "TEST" stays in the field after the refusal because React keeps a typed value on the same page; a real coordinator can't type in the disabled field, so this is not a bug.)
4. **Announcements reach the student** (on aike's OK): the demo coordinator sent "TEST announcement (walkthrough), please ignore" to "Students without a company": "Sent to 5 people." The throwaway student's dashboard showed it. Recipients: the throwaway student and 4 unplaced demo students (Bea, Elle, Andrea, Dominic). Right after, by SQL: the announcement and its 5 notifications deleted, checked 0 left. The `notification.broadcast` audit row is kept, as in earlier cleanups.
5. **Live site** (https://mmcl-practicum-system.vercel.app, throwaway student only; aike was away from the PC, so the deployment was checked from the site itself): the raw HTML of `/student` has no loading placeholder (`animate-pulse rounded-xl`) while `/coordinator` (still has its `loading.tsx`) has it, as on the local build of `be8320d`: the live site runs the fix. Two requests in a row and two withdrawals in a row each updated the page (4 to 6 s); with 2 synthetic unread notifications (inserted by SQL for the throwaway student), "Mark all read" changed the page to "All caught up" in about 3 s, DB: 0 unread. First-byte timing could not tell the versions apart on Vercel (about 40 ms either way).

### Cleanup (2026-12-09, second test student)
- `npm run backup` first (`../backups/2026-12-09`, replaced).
- `scripts/cleanup-test-data.mjs`: added `2099test.walkthrough2@live.mcl.edu.ph`. Dry run: 1 account, 1 placement, 2 notifications (the synthetic ones); applied.
- By SQL: 8 staff notifications "Endorsement request from Walkthrough Student 2 (test)". Checked after: no user, sign-in account, placement, letter request or notification of the test student left.
- Letter counter: 2026 read 26 although this walkthrough issued no letter. `audit_log`: the e2e suite issued END-2026-0026 at 07:15 Manila time during the full run (a letter test in `lifecycle`, `pre-practicum` or `proposal-proofs`; which one not checked), and deleted its test rows but not the counter. No letter holds 0026; counter set back to 25. **For the next full run:** reset the counter afterwards (or make that test put it back).
- The temporary spec `tests/e2e/walkthrough-student.spec.ts` was deleted; the production server stopped (port 3000 free). `npm test` 117/117.

### Report for aike (remaining student checks, 2026-12-09)
All 5 remaining student checks done; **no new student bug**. Only this doc and one line in the cleanup script changed (not committed).
1. Full e2e: 300 passed, 3 failed from stale coordinator test data (Gian's grade removed in F3; an old placement id), not from the student commits. Coordinator-side test fixes noted, not done.
2. Two requests and two withdrawals in a row: work (local and live).
3. Server refuses a grade while documents are missing: yes, nothing saved.
4. Announcements reach the student: yes; the test announcement and its 5 notifications (4 demo students) were deleted right after.
5. Live site runs the fix (`be8320d`); withdraw twice and "Mark all read" work there.
Follow-ups for other sessions: fix the 3 coordinator e2e tests; make the letter test reset the counter; the finding 3 trade-off (no placeholder between student pages) still waits for aike.
