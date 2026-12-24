# UAT Day 2 fixes and Day 3 builds, 2026-11-17

Branch: `uat/day2`, made from `feature/coordinator` @ `9505bf3`. **Not committed or pushed** (waiting for aike's approval). Follows the Day 1 retest in `docs/status/retest-2026-11-16.md`. Day 2 of `docs/status/uat-plan.md`.

## What changed and why

| # | Change | Why |
|---|---|---|
| 1 | Deactivated students are left out of every term list and count. | Day 1 bug 2: a deactivated student still showed on Students, in dashboard counts, in the adviser's advisees and load, and in the "unassigned" picker. |
| 2 | Visit proofs open in the browser. | Day 1 bug 1: they were sent as `application/octet-stream`, so the browser downloaded them. |
| 3 | The site has an icon (the MCL crest). | Day 1 bug 3: `/favicon.ico` gave a 404 on every page. |
| 4 | "OSPAGE" → "OSPGE" on the student's host evaluation page. | Day 1 bug 4 (typo). |
| 5 | A Company Supervisor must give a reason to reject a DTR day or a weekly journal. | Decision C1, chosen by aike on a decision card in the project thread, 2026-11-16. |
| 6 | The final grade stays locked until every required document is approved. | Decision C2, chosen by aike on a decision card in the project thread, 2026-11-16. |
| 7 | DTR hours always take off the mandatory 1-hour lunch break, on every day. | Decision C7 by aike, 2026-11-16 (per their professor): the break is mandatory and can't be shortened to gain hours, so half and partial days are reduced too. Closes Day 1 bug 5. (A first version deducted it only from days over 5 hours; aike corrected that the same day.) |

## How each works

**1. Deactivated students.** `queryPlacements` in `lib/db.ts` now drops placements whose student account is not active (new helper `inactiveStudentIds()`). Every list goes through it: `listPlacements` (`lib/lists.ts`) feeds the coordinator's Students list, dashboard, requirements and endorsements queues, the adviser assignment page, the adviser's My students and visits, the supervisor's trainees and the SIP and other reports, and `lib/contacts.ts` uses it too. Pass `includeInactive: true` to keep them. Two places that read `placement` directly now use it as well: the adviser load on `/coordinator/faculty` and the advisee announcement (`postAdviseeAnnouncement`). The coordinator's group announcement (`broadcast`) also skips deactivated accounts, as "Everyone" already did. Accounts (`/coordinator/accounts`) still lists inactive accounts, so they can be found and reactivated. A deactivated student's own page (`/coordinator/students/<id>`) still opens from a direct link.

**2. Visit proofs.** The visit table has no MIME type column. Every proof passed the same file-signature check (`sniff` in `lib/files.ts`) when it was uploaded, so `app/api/files/[id]/route.ts` now runs that check again on the decrypted bytes and sends the matching type (PDF, JPG, PNG, Word). No migration.

**3. Icon.** `app/icon.png` is the crest cut from `public/images/mcl-logo.png` (256 × 256). Next.js adds `<link rel="icon" href="/icon.png?…">` to every page.

**5. Reason on rejection (C1).** `reviewTimeRecord` and `verifyJournal` in `app/hte/actions.ts` refuse a rejection with no reason ("Give a reason for rejecting this day, so the student knows what to fix."). On `/hte/trainees/<id>` the reason box is now "Reason (required to reject)" and `required`; the Approve button has `formNoValidate`, so approving still needs no reason. The bulk "Approve all pending" (`verifyTimeRecords`) can only approve, so it needed no change. The student already sees both reasons on Weekly Reports (`app/student/reports/page.tsx`: "Reason: …" under the day, "Supervisor: …" under the journal).

**6. Grade lock (C2).** New `missingRequirements()` in `lib/practicum.ts`: the required documents (the same list the student's Requirements page shows, from `loadPlacementBundle`) whose latest submission is not approved. In `encodeGrade` (`app/coordinator/actions.ts`), setting or changing a non-empty grade (or its notes) is refused while any are missing, and nothing is saved ("The final grade stays locked until every requirement is approved. Still missing: …"). Clearing a grade is always allowed. On `/coordinator/students/<id>` the grade box is disabled when there is no grade yet, a box lists the missing documents, and the hint says so. When a student already has a grade from before this rule (Gian has "P"), the box stays editable so the grade can be cleared, but a change is refused.

**7. Lunch break (C7).** One function, `dtrHours()` in `lib/time.ts`: span from time in to time out, minus 1 hour (`LUNCH_HOURS`), never below 0. `addTimeRecord` (`app/student/actions.ts`) uses it instead of its old private `hoursBetween`, and refuses a day of 1 hour or less ("That day is 1 hour or shorter. The 1-hour lunch break is always deducted, so it would count as 0 hours. Check the times."). Hours are stored in `dtr.hours` when the day is saved, and every total (student progress bar, coordinator lists, reports, "short on hours") adds up that stored column, so they all follow the rule. Days entered as plain hours (time in and out left blank) are taken as entered. The student's DTR form now says: "A 1-hour lunch break is deducted from every day." Test file `tests/dtr-hours.test.ts`: 9–18 = 8, 9–15 = 5, 8–12 = 3, 8–17 = 8, 8–16:30 = 7.5, and 8–9 / 8–8:30 = 0.

**Existing rows recalculated (aike approved, 2026-11-16).** All 12 DTR rows in the dev database were checked against the rule; 1 differed and was updated (matched by id and old value):

| dtr_id | Date | Times | Status | Old hours | New hours |
|---|---|---|---|---|---|
| `af91ecb6-bf97-4c53-ae55-12c1623788d9` | 2026-08-31 (Gian) | 08:00–16:30 | approved | 8.5 | 7.5 |

A second check found no row that differs. **Gian's approved total is now 87.5 h** (was 88.5).

## Files

| File | Change |
|---|---|
| `lib/db.ts` | `inactiveStudentIds()`; `queryPlacements` leaves out deactivated students unless `includeInactive`. |
| `app/coordinator/faculty/page.tsx` | Adviser load counts via `queryPlacements` (active students only). |
| `app/faculty/actions.ts` | Advisee announcement recipients via `queryPlacements`. |
| `app/coordinator/actions.ts` | `broadcast` skips deactivated accounts; `encodeGrade` grade lock (C2). |
| `app/api/files/[id]/route.ts` | Visit proof type from the file's signature. |
| `app/icon.png` | New: site icon. |
| `app/student/evaluation/page.tsx` | OSPAGE → OSPGE. |
| `app/hte/actions.ts` | Reason required to reject a day or a journal (C1). |
| `app/hte/trainees/[id]/page.tsx` | Reason box required; Approve skips the check. |
| `lib/practicum.ts` | `missingRequirements()`. |
| `app/coordinator/students/[id]/page.tsx` | Grade box locked, missing documents listed. |
| `lib/time.ts` | `dtrHours()` with the lunch break rule. |
| `app/student/actions.ts` | `addTimeRecord` uses `dtrHours()`. |
| `app/student/reports/page.tsx` | Lunch break note on the DTR form. |
| `tests/dtr-hours.test.ts` | New: 5 tests for the rule. |

No migration, no new dependency.

## How it was tested

Checks on `uat/day2` (final run, after the C7 correction): `npm test` **17 of 17 pass** (11 old + 6 lunch-break tests), `npm run lint` **0 errors** (the old `<img>` warning), `npm run build` **passed**.

Retest on the production build (`npm start`) against `practicum-dev`, headless Edge driven by Playwright, as the role that uses each feature. Scripts: `C:\Users\raikk\Projects\retest-2026-11-16\run-day2.mjs` and `run-day2-c2.mjs`. **15 of 15 checks pass.**

| Fix | Check | Result |
|---|---|---|
| 1 | Coordinator with 3 deactivated RETEST students | Students (4), dashboard "Students this term" 4, unassigned picker 0, Prof. Ramon "4 of 5". Accounts still lists all 3. ✅ |
| 1 | Reactivate Retest Student One, assign to Prof. Ramon, then deactivate | While active: load 5 of 5, Advisees 5, shown in picker. After deactivation: load 4 of 5, Advisees 4, gone from My students, advisee announcement "Sent to 4 advisees." ✅ |
| 2 | Open both visit proofs as the adviser | `200 application/pdf`, `inline`. ✅ |
| 3 | Fresh `/login` | `<link rel=icon href="/icon.png?…">` → 200 `image/png`; 0 console errors (was 1). ✅ |
| 4 | Student host evaluation page | "…for the coordinator and OSPGE." ✅ |
| 5 | Supervisor rejects a DTR day with no reason | Browser blocks it ("Please fill out this field."); with the browser check removed, the server refuses ("Give a reason for rejecting this day…"); the day stays pending. ✅ |
| 5 | Reject the day with a reason | "Time record rejected."; the student's Weekly Reports shows the reason. ✅ |
| 5 | Approve a day with the reason box empty | "Time record approved." ✅ |
| 5 | Same three checks for a weekly journal | Refused without a reason; rejected with one and shown to the student; approved with none. ✅ |
| 7 | Student saves 09:00–18:00, 09:00–15:00, 08:00–12:00, then 08:00–09:00 (final rule, retested after aike's correction) | 8 h, 5 h, 3 h (message and DB); 08:00–09:00 refused ("That day is 1 hour or shorter…"), nothing saved; the note "A 1-hour lunch break is deducted from every day." shows on the form. Test rows deleted afterwards. ✅ |
| 6 | Test New Student (no grade) and Gian (grade P from before) | Test New Student: grade box disabled, missing list shown. Gian: 6 missing documents listed, box editable for clearing only. ✅ |
| 6 | Change Gian's grade while documents are missing | Refused with the missing list; grade stays P and the presentation score in the same form was not saved either. ✅ |
| 6 | RETEST student uploads all 8 required documents, coordinator approves them | Lock gone; grade P saved; then cleared ("row gone"). ✅ |
| All | Changed pages at 390 px (`/hte/trainees/<id>`, `/coordinator/students/<id>`, `/student/reports`) | No sideways scroll, 0 console errors. ✅ |

## Test data

- Deleted the Day 1 RETEST DTR rows for Gian (2026-09-01 to 09-03, created by the retest on 2026-11-16, ids matched to the Day 1 audit entries). Gian's approved hours went back to 88.5, then to **87.5** after the C7 recalculation of his 2026-08-31 day.
- Everything the Day 2 retest created for Gian was deleted at the end (5 DTR days, 2 "RETEST journal" weeks). Gian's grade (P), presentation score (92) and adviser evaluation (P) are unchanged.
- Retest Student Created (`retest.created@example.com`) now has 8 approved RETEST documents; the account is deactivated again. Retest Student One was assigned and then unassigned; deactivated. Prof. Ramon's load is 4 of 5.
- One more advisee announcement, "RETEST day 2 adviser announcement".
- All demo accounts are active; the current term is unchanged.

## Day 3 (same branch, still not committed)

### A2: students download blank forms

On `/student/requirements`, each checklist item with a blank form attached by the admin now shows **Download blank form**, linking to the existing `/api/templates/<stage id>` route (no new API; that route already lets any signed-in user download and audits `stage_template.download`). Only the student view shows it (`components/practicum/Requirements.tsx`, `uploadAction` view); the coordinator's student page is unchanged.

Tested as the student: exactly 1 link, on OVPAA-030A Practicum Intent Form (the only item with a form); the download is `RETEST-blank-intent-form.pdf`, 609 bytes, matching the admin's upload; 1 `stage_template.download` audit row by the student; 0 links on the coordinator's student page; no sideways scroll or console errors at 390 px.

### Performance check

| Item | Finding | Change |
|---|---|---|
| Function region | `vercel.json` already has `"regions": ["sin1"]` (Singapore, same area as Supabase `ap-southeast-1`), since commit `a3a2952`. | None needed. |
| Profile lookup per request | `getCurrentProfile` is already wrapped in React `cache()` (`lib/auth.ts:12`), so `requireRole` / `requireStaff` reuse one lookup per request. | None needed. |

Because nothing needed changing, there is no before/after. Local numbers on the production build (`npm start` on the PC, database in Singapore), median of 5 loads after a warm-up:

| Page | Server response (TTFB) | Full load |
|---|---|---|
| Student dashboard `/student` | 589 ms | 2021 ms |
| Coordinator Students `/coordinator/students` | 573 ms | 1641 ms |
| Coordinator student page `/coordinator/students/<id>` | 635 ms | 2402 ms |

These are from the PC over home internet to Singapore; Vercel `sin1` sits next to the database, so live numbers should be lower. They were not measured on Vercel. Note: the Day 2 fix 1 adds two small queries (`inactiveStudentIds`) to each list load; they are included in these numbers.

### Checks (Day 3)

`npm test` 16 of 16 pass, `npm run lint` 0 errors (1 old warning), `npm run build` passed. (After the C7 correction: 17 of 17, lint 0 errors, build passed.)

## Still open

- C1 and C2 were confirmed by aike on decision cards in the project thread on 2026-11-16. C7 (mandatory lunch, always deducted) was decided by aike on 2026-11-16, per their professor. These are project working decisions, not confirmed institutional rules (see `docs/architecture/decision-record-a1-a5.md`).
