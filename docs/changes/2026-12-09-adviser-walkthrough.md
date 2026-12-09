# Practicum Adviser walkthrough, 2026-12-09 (PLT-4)

One throwaway synthetic student (2099-9904, "Walkthrough Adviser Student (test)", `2099test.walkthrough4@live.mcl.edu.ph`) was created through the coordinator's account form and assigned to the demo adviser (Prof. Ramon), with Gian's company and supervisor, Deployed, Dec 1, 2026 to Mar 31, 2027, required hours 200 (test value for this placement only). Four journal weeks were inserted directly (three approved by the supervisor, one still pending). The adviser's functions were then walked by a temporary, untracked spec (`tests/e2e/walkthrough-adviser.spec.ts`) on the production build (`next start`) against the dev database, which is also the live site's database.

This ran at the same time as the coordinator walkthrough in another session, which shared the same server. It did not touch that session's test student (2099-9903) or the coordinator's notifications.

## Findings

| # | What the adviser sees | Status |
|---|---|---|
| A1 | A second action right after another one on the same student page stays on "Saving…" and the page never updates: acknowledging a second journal, logging a second visit, updating the P/F/C. "Mark all read" on the dashboard stays on "Marking…". Each time the change **is saved** (checked in the database); a reload shows it. | Fixed (aike's OK, 2026-12-09): `app/faculty/loading.tsx` removed, same cause as student finding 3; guarded by `tests/faculty-no-route-loading.test.ts`. Verified on a fresh production build, same spec: every second action in a row and "Mark all read" settle in 2 to 4.5 s with no pending text. Same trade-off as the student's: no grey placeholder between adviser pages. |
| A2 | The dashboard counts a week that is still waiting for the company supervisor as "to review" (stat card and the student's row), but the student page says "Nothing is waiting for you" and shows no Acknowledge button. Seen on the demo data too: Gian shows "1" to review, a week from Aug 24 the supervisor hasn't approved. | Fixed (aike's OK, 2026-12-09): the dashboard counted every `submitted` journal; the student page applied the supervisor-first rule. Both now use `adviserCanReview` (`lib/journal-review.ts`, `tests/journal-review.test.ts`). Verified on a production build: "Journals to review" went from 5 to 3 (the test student's supervisor-pending week and Gian's Aug 24 week no longer counted). |
| A3 | Opening another adviser's student shows "Loading…" for about 2.5 s, then "Page not found". The HTTP status is 200, not 404 (the not-found page comes in the streamed response after the loading placeholder). Nothing of the other student is shown. | Gone with the A1 fix: "Page not found" shows directly (about 1.5 s) and the status is 404. Not a data leak before either. |

## Functions tested

- **Sign-in and dashboard:** lands on `/faculty` in about 4.4 s; 4 advisees (Bea, Elle, Gian, the test student), stats Journals to review, Visited, Evaluated; the test student's row opens the student page.
- **Journals:** a week still waiting for the supervisor shows "Waiting for the company supervisor" and no Acknowledge button; the to-do list names the weeks to review. Return without a remark is refused ("Add a remark explaining what to fix."). Acknowledge works (first time). Return with a remark works, and the remark is saved. A forced Acknowledge on the supervisor-pending week (button value changed in the browser) is refused by the server ("Wait for the company supervisor to approve this week…"). Database after: weeks 1 and 2 acknowledged, week 3 still submitted, week 4 returned with the remark.
- **Visits:** a note shorter than 10 characters (browser check removed) is refused ("Write your observations."); a text file named `.pdf` as proof is refused ("The proof must be a PDF, JPG, PNG, or Word file."); a visit with a real PDF proof is logged; the proof downloads as `application/pdf` with the same bytes as the upload; signed out, the proof link redirects to sign-in (307). A second visit was saved (A1 froze the page).
- **P/F/C evaluation:** Submit P works, the button becomes "Update"; Update to C saved C with its notes (A1 froze the page).
- **Access:** another adviser's student (Carlo, BSCS) shows "Page not found" (A3).
- **Visit Logs:** opens from the menu; the map shows one grouped pin (NorthPeak, 2 students, Visited); the visit log lists the test student's two visits.
- **Forms:** opens from the menu; "Your forms" is empty as decided for the demo; one student form downloads as a real PDF.
- **Announcements:** the page opens from the menu. **Sending was not tested:** it would notify the demo students (Bea, Elle, Gian).
- **Mark all read:** marked all 31 read in the database, the button disappeared from the list, but the card stayed on "Marking…" (A1). The 31 were set back to unread right after.
- **Not tested:** profile save (same component as the student's, tested there); phone width (covered by `a11y.spec.ts`); a real touch phone.

## Checks (2026-12-09, after the A1 fix)

- `npm run build` OK (after A1, and again after A2); `npm run lint` 0 errors (1 old warning, run after A1); `npm test` 122/122 (after A2).
- The walkthrough spec rerun on that build: 2 passed, every step OK (journals, visits, P/F/C, access, menu pages, Mark all read).
- The other session's coordinator fix (`4008aa2`) was in the same build.

## Cleanup

Done on aike's OK (2026-12-09):
- `npm run backup` first (`../backups`, 2026-12-09).
- `scripts/cleanup-test-data.mjs`: added the test student's email. Dry run: 1 account, 1 student, 1 placement, 0 uploads, 21 notifications (the student's own, and the "Adviser evaluation for …" notices to staff from the three runs). Applied; journals and visits went with the placement.
- The script does not remove a test placement's visit proof files: the 3 files left by the three runs (`<placement>/visit-*.bin`) were removed from the `documents` bucket by a one-off script (not kept).
- Checked after (read-only): no `users` row, sign-in account, student, placement, journal, visit, notification or stored file of the test student; `endorsement_counter` 2026 = 25. The adviser's 31 unread notifications were restored by the spec after each run. `audit_log` rows are kept, as in earlier cleanups.
- Not ours: one new unread "1 practicum student was assigned to you" for the demo adviser at 20:36, after the last adviser run (that spec set the adviser in the database, which sends no notice); it came from the coordinator walkthrough's adviser assignment and was deleted by that session on aike's OK (see `2026-12-09-coordinator-walkthrough.md`, Cleanup).
