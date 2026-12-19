# 2026-12-08 · Walkthrough finding F3 (seed students Gian and Elle)

Requirement: PLT-4 (defense walkthrough). Each change on aike's OK, one at a time.

## What was found (verified in code and in `practicum-dev`)
- Gian's "212.5 of 300" on the coordinator dashboard is **hours left** (300 − 87.5), not hours done. He has one placement with 87.5 approved hours, the figure the SIP report shows. No conflict.
- Gian's final grade P was entered 2026-11-16 (the Day 1 retest), not by `demo-data`: a leftover.
- Elle's intent form: version 1 rejected, version 2 waiting since Oct 5 (seed).

## What changed
- Database (`practicum-dev`): Gian's grade P deleted (it is in the 2026-12-08 backup, `../backups/2026-12-08/tables/final_grade.json`); Gian marked qualified, `qualified_by` his coordinator (Maria Coordinator (demo)), as the app's own action sets it.
- Code: `app/coordinator/page.tsx`, the "Hours left" cell reads "212.5 h left of 300" instead of "212.5 of 300".
- Kept as is: Elle's waiting form (the coordinator can review it live).

## Checks
- `npx tsc --noEmit` OK; ESLint on the page OK; `npm run build` OK.
- Local production build, signed in as the demo coordinator: the card shows "212.5 h left of 300" for Gian; no console errors.
- Not run: the full e2e suite (no test reads this cell).

## F5, same day: demo company descriptions
- Each of the 6 demo companies now has one invented sentence for its industry, instead of "Synthetic demo company (defense demo data).": `COMPANY_DESCRIPTIONS` in `scripts/demo-data-plan.mjs`, and the same 6 rows updated in `practicum-dev` by SQL (only rows still holding the old text; the demo data was not re-applied, so no demo student was reset).
- Checks: `npm test` 107/107; the plan prints the 6 new descriptions; on a local production build the student company list (as Gian) shows them and no longer shows the old text.

## F6, same day: repeated comment on Carmona's ratings page
- Cause (verified): the demo data gave both adviser visits of the low-rating placement the same company comment. The second visit (Aug 19) now has its own: `scripts/demo-data-plan.mjs` and that one `progress_report` row in `practicum-dev`.
- Checks: `npm test` 107/107; on a local production build the OSPGE ratings page lists the two different comments. The same page still lists the supervisor feedback "Needs closer guidance on safety procedures." twice (same cause; open).
- Same day: the second visit's supervisor feedback now reads "Follows safety procedures now; still needs reminders on documentation." (script and the one row). `npm test` 107/107; the ratings page lists each Carmona line once.
- Still open (F6b): Bayside, Los Baños and San Pedro each repeat 2 company and 2 supervisor comments, because the demo data picks visit comments from short lists.

## F6b, same day: repeated visit comments at Bayside, Los Baños and San Pedro
- Cause (verified): `visits()` in `scripts/demo-data-plan.mjs` picked supervisor feedback and company comments by student number from lists of 5, so students at one company shared lines.
- Fix: 3 more invented lines in each list; each company's visits take the next unused lines (a per-company `slot`). New unit test in `tests/demo-data.test.ts`: no company lists the same visit comment twice.
- Database: a read-only check matched all 32 demo visits in `practicum-dev` to the plan; 24 had different text and were updated (supervisor feedback and company comment only).
- Checks: `npm test` 108/108, `npx tsc --noEmit` OK; ratings page as the OSPGE on a local production build: no repeated visit comment in the current term or in "Every term".
- Still open (F6c): in "Every term", the students' own host comments repeat once each at those 3 companies (`HOST_COMMENTS`, same cause).

## F6c, same day: repeated student comments in "Every term"
- Cause (verified): the students' own comments on their company (`HOST_COMMENTS`) were picked by student number, so two students at one company in different terms shared a line.
- Fix: 3 more invented lines; each company starts at its own line and takes the next unused one. New unit test in `tests/demo-data.test.ts`; the older "comments vary" test still passes.
- Database: each of the 8 demo students has one host evaluation; 7 had different text and were updated (`hte_evaluation.comments` only).
- Checks: `npm test` 109/109, `npx tsc --noEmit` OK; ratings page as the OSPGE on a local production build, current term and "Every term": no repeated comment on any company.

## F7 (map part), same day: Gabriel's first adviser visit is logged live
- Why: in walkthrough step 2.7 Teresa logs a visit to Bayside, but every pin was already Visited, so MAP-4's "the pin shows visited" was not visible.
- Database: Gabriel's one visit (2026-09-16, no proof file) deleted; the other Bayside visits' comments re-synced to the plan (6 rows), since skipping Gabriel shifts their lines.
- Script: `LIVE_VISIT_STUDENT` in `scripts/demo-data-plan.mjs` gives Gabriel no planned visit.
- Checks: `npm test` 109/109; Teresa's Visit Logs on a local production build: Bayside orange "Partly visited", "Not yet visited: Gabriel Tan (demo) at Bayside Cloud Works", the other 4 companies Visited.
- F7 (forms part): kept empty on aike's choice (no adviser form named; forms are not invented). Step 2.8 of the walkthrough gives the presenter a line for it.

## F8, same day: an announcement for Andrea
- Why: Andrea (BSIT, pre-practicum, no adviser) opens the walkthrough, and no demo announcement reached her.
- Database: one announcement from Maria Coordinator (demo), "Check your requirements checklist", audience everyone, to the 9 current BSIT demo students and Teresa, plus their 10 notifications.
- Script: a plan announcement can name `coordinatorOf` instead of an author; `scripts/demo-data.mjs` posts it as that program's existing coordinator, and its remove step deletes it by title (it does not cascade with the demo users).
- Checks: `node --check` and ESLint on the script OK; `npm test` 109/109; Andrea's dashboard on a local production build shows it under "From your school", 1 unread. The script's apply and remove runs were not exercised (that would reset the demo data).
- Seen while checking (F14, not changed): Andrea's dashboard says "Your final grade unlocks once every requirement is approved." before she is placed.

## F14, same day: no final-grade line before placement
- `lib/next-action.ts`: with requirements still open and no company yet, the dashboard says "Upload each one; your coordinator reviews it." instead of "Your final grade unlocks once every requirement is approved." Placed students keep the old line.
- Checks: 2 new unit tests in `tests/next-action.test.ts` (the first failed before the change); `npm test` 111/111, `npx tsc --noEmit` OK, `npm run build` OK; Andrea's dashboard on a local production build shows the new line.

## F9, same day: SIP report words split in print
- Cause (verified): the print style `overflow-wrap: anywhere` (2026-12-07, lessons-learned) lets the table shrink columns below a word's width, so words broke mid-word ("Deploye/d").
- Fix: `overflow-wrap: break-word` in `components/practicum/SipReport.tsx`; a word now breaks only if it alone is wider than its column. Screens unchanged.
- Test: the POST-7 test in `tests/e2e/coordinator-proofs.spec.ts` now prints at 1000 px wide and checks that no word is wider than its cell (a wrap after a hyphen is allowed) and the table fits. It failed on the old style ("Endorsed", "Deployed", "Student") and passes now.
- Checks: POST-7 and POST-9 browser tests 3/3 on a local production build; `npx tsc --noEmit` OK; ESLint on both files OK; `npm run build` OK. Not seen by eye this time: the header repeating on page 2 (the table head was not changed).
- Still left: student numbers, sections and dates can wrap at their hyphens ("2099-" / "0001", "2026-" / "08-17").

## F10, same day: Gabriel's rejected day near the top of his list
- Cause (verified): the plan rejected his 10th day (2026-08-31), and the student's time records list shows the newest week first, so the day sat about 14 weeks down.
- Script: `scripts/demo-data-plan.mjs` now rejects the last day before the waiting (last 7 days) window, so it stays near the top whatever day the data is applied.
- Database: Gabriel's 2026-08-31 row set to approved and 2026-11-30 to rejected with the same reason (both 8 h, already reviewed by Lorna). Approved hours still 596.0, waiting 39.5.
- Checks: new unit test in `tests/demo-data.test.ts`; `npm test` 112/112. Not seen on Gabriel's page: signing in as him was not possible in this session; the order follows from the page's newest-week-first grouping.

## F11, same day: endorsement reference numbers in order
- Cause (verified): the demo plan gave its 21 letters `DEMO-0005` to `DEMO-0025`, outside the app's END-<year>-NNNN numbering, and test runs had moved the 2026 counter to 28 (the app never reuses a number, which is correct). The live letter in step 1.9 would have been END-2026-0029, after 0005.
- Script: `scripts/demo-data-plan.mjs` no longer sets a number; `scripts/demo-data.mjs --apply` numbers the issued letters in issue-date order from `endorsement_counter` and moves the counter on. Not run (it would reset the demo data); checked with `node --check` and `npm test` 112/112.
- Database (aike's OK for all 25): every issued letter renumbered END-2026-0001 to 0025 by `issued_at`, then student email; the 2026 counter set to 25. Gian, Bea and Elle's seed and test letters changed too, so they no longer match the numbers in `scripts/seed.mjs` (the e2e tests read Gian's number from the database). No notification or audit entry held a `DEMO-` number.
- Renumber again after a full reset (dev database, SQL editor):
  ```sql
  with ordered as (
    select e.preference_id, row_number() over (order by e.issued_at, u.email) as n
    from student_hte_preference e join placement p using (placement_id) join student s using (student_id) join users u on u.user_id = s.user_id
    where e.reference_no like 'END-2026-%')
  update student_hte_preference e set reference_no = 'TMP-' || o.n from ordered o where e.preference_id = o.preference_id;
  update student_hte_preference set reference_no = 'END-2026-' || lpad(substring(reference_no from 5), 4, '0') where reference_no like 'TMP-%';
  update endorsement_counter set last_no = (select count(*) from student_hte_preference where reference_no like 'END-2026-%') where year = 2026;
  ```
- Not seen on the Endorsements page (the browser here was signed in as a student). Letters issued on the same day share a time, so their order within that day on the page is not checked.
