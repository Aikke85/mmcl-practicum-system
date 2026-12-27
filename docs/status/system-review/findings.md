# System review: findings (2026-11-16)

Review only. No app code was changed for this report. All checks ran against a production build (`next build` + `next start`) on `uat/day2`, with the uncommitted student UX pass included. Scores use [rubric.md](rubric.md). Screenshots of every page, for every role, at 1440 px and 390 px are in [before/](before/).

## Summary

| Area | Result |
|---|---|
| End-to-end lifecycle, all 6 roles, real UI, checked in the database and audit log | **42 of 43 steps pass.** The one failure was a selector in my test script, not the app; the step is covered by B1. |
| Access by URL (7 viewers × 37 pages + 7 file/export links) | **All refusals correct.** No refused page sent protected data, even in the raw HTML (27 pages checked). |
| Server actions called directly (tampered IDs, other roles' actions) | **21 of 21 refused**, each by the right check, with no database change. A separate test confirmed password resets on the admin, OSPGE and another program's adviser are refused. |
| Accessibility (axe-core 4.10, WCAG 2.2 A/AA, 100 page views) | 2 rule types fail: text contrast (38 page views, **one colour token**) and keyboard access to 2 scrolling tables. 0 unlabeled inputs. **0 pages scroll sideways at 390 px.** |
| Confirmed bugs | **2 major** (B1, B2), 1 major UX gap that loses typed text (B3), 6 minor. |
| `npm test` / build | 17 of 17 pass / production build passes (1 old `<img>` warning). |

Scripts (in `C:\Users\raikk\Projects\retest-2026-11-16\e2e\`): `lifecycle.mjs`, `access.mjs`, `verify-access.mjs`, `verify-leak.mjs`, `tamper.mjs`, `repro-tick.mjs`, `repro-broadcast.mjs`, `repro-reset.mjs`, `sweep.mjs` (screens + axe), `uat-cleanup.mjs`. All test data was synthetic (UAT-TEST) and has been deleted. The only side effect: the test used letter number END-2026-0007, so the next real letter is END-2026-0008.

---

## 1. Functional bugs and access issues

| # | Severity | Issue | Proof | Proposed fix |
|---|---|---|---|---|
| **B1** | **Major** | On a coordinator's student page, the "Mark as done" tick also appears on checklist items that **need a file**. Ticking one saves an **approved document with no file**. This unlocks the final grade (C2) with a document missing, and the student can no longer upload it ("already approved"). The page just says "Step updated." | `repro-tick.mjs`: Test New Student, "Practicum Confirmation and Acceptance Form" → row `approved`, `file_url: null` (removed again). Cause: `Tracker.tsx` shows the tick for every step without `auto_key`, and `toggleStep` doesn't check `requires_file`. | Show the tick only on steps without a file. In `toggleStep`, refuse steps that need a file or don't apply to the student's program. |
| **B2** | **Major** (privacy, scope) | A coordinator's announcement to **"Everyone"** reaches the **whole school**: other programs' students and advisers, every company supervisor, the admin and OSPGE. **"All company supervisors"** also reaches supervisors with no trainee from the coordinator's program. A coordinator's scope is one program everywhere else. | `repro-broadcast.mjs`: a BSIT coordinator reached 17 people, including BSCS and BMMA students, the BSCS adviser and the BSCS-only supervisor (deleted afterwards). Cause: `broadcast` in `app/coordinator/actions.ts` skips the program filter for `everyone` and `hte`. | For coordinators, "Everyone" becomes "Everyone in my program" (its students, its advisers, and its interns' supervisors), and "company supervisors" becomes "my interns' supervisors". Admin stays school-wide. |
| **B3** | **Major** (UX, data loss) | When the server refuses a form, the page reloads with an error and **everything typed is lost**. This includes weekly journals (up to 8,000 characters), visit observations, review remarks, new accounts, companies and postings. Rubric F2 / NN/g. | Every action uses `fail()`, which is a redirect; the form re-renders from the server. | A small client helper that saves the form's text before sending and puts it back if the page comes back with an error. No server change. |
| B4 | Minor | A student proposing a company that isn't listed creates the company row **before** the open-request limit and duplicate checks. A refused request leaves an orphan company. Each proposal of the same name also adds another company. | `requestEndorsement`, lines 101–117. | Run the checks first. Reuse a company with the same name. |
| B5 | Minor | Text length is limited only in the browser (`maxLength`). A crafted request can store any length. | `lib/flash.ts` `str()`. | Cap text on the server (same limits as the forms). |
| B6 | Minor | Placement save accepts an end date before the start date, and 0 or negative required hours. | `updatePlacement`. | Validate both. |
| B7 | Minor | Dates in notifications are raw (`Week of 2026-09-21`, `time record for 2026-09-07`). Everywhere else they read "Sep 21, 2026". | `student/actions.ts:323`, `hte/actions.ts:82, 138`. | Use `formatDate`. |
| B8 | Minor | `decideEndorsement` reads the request before checking the user's role. Nothing leaks (it then refuses), but the order is wrong. | `coordinator/actions.ts:360`. | Check the role first. |
| B9 | Data note | Gian has a final grade "P" from before the grade lock (C2), while 6 documents are still missing. His Home says "Final grade: P" and "Get your 6 remaining requirements approved". | Live data. | **Owner decision:** clear the old grade or keep it. |
| B10 | Environment | `next dev` crashed twice and threw `__webpack_modules__[moduleId] is not a function` (500 on some pages) after a `next build` ran on the same `.next` folder. The production build has none of this. | Server logs, 2026-11-16. | Workflow only: stop `dev` before `build`, and delete `.next` when switching. Not an app bug. |

What was proven to work (selection; full list in `lifecycle-results.json`): skill assessment → recommendations show the new company and posting → endorsement request → letter issued (END-2026-0007) and shown to the student → "accepted" sets the company → deployment → supervisor confirms acceptance → DTR (8 h with the lunch rule) → future date blocked → C1 (reject needs a reason, student notified) → student fixes the day (back to pending, 7 h) → attendance "late" → bulk approve → adviser acknowledges the journal (only after supervisor approval) → visit with proof (opens as PDF) → P/F/C → phase lock (deployment documents hidden until pre-practicum is approved) → return with remark → v2 upload → C2 grade lock → all 8 documents approved → rating, performance evaluation (the admin's new criterion appears) → grade encoded and shown to the student → SIP and 3 reports contain the student → coordinator and adviser announcements delivered → password reset, deactivate (sign-in refused), reactivate → CSV import. Audit actions written: 39 kinds.

---

## 2. Accessibility (WCAG 2.2 AA)

| # | Severity | Issue | Where | Proposed fix |
|---|---|---|---|---|
| A1 | Major (1.4.3) | Grey helper text is 4.35:1 on the page background and 4.24:1 on grey chips (needs 4.5:1). | 38 of 100 page views, every role. All from one token, `muted` `#6B7280`. | Change the token to `#5B6472`: 5.09:1 to 5.98:1 on every background it's used on. No layout change. |
| A2 | Minor (2.1.1) | The wide report tables scroll sideways, but a keyboard user can't focus them to scroll. | SIP Report, Reports. | Make the table's scroll box focusable with a label (`components/ui/Form.tsx` `Table`). |
| A3 | Minor (3.3.4) | The final grade, P/F/C and the supervisor's performance evaluation are saved without a "Are you sure?" step. Other irreversible actions already have one. | Coordinator student page, adviser student page, trainee page. | Add the same confirm. |

Passed: 0 unlabeled inputs. Save messages use `role="status"` / `role="alert"`. No sideways scroll at 390 px on any page. The checklist tick buttons look 16 px, but an `::after` overlay widens their tap area to about 40 px, so they pass 2.5.8.

---

## 3. UI/UX by role

Severity: **Major** = users are likely to miss or misread something they need. Minor = polish.

### Shared (all staff portals)

| # | Sev. | Issue (rubric) | Proposed fix |
|---|---|---|---|
| U1 | Major | On detail pages the header shows the section ("My Trainees", "Students", "My Students"), not the person, and **desktop has no back link** (phones do). (H3, H4) | Show the back arrow on desktop too. Put the student's name as the page title. |
| U2 | Major | Staff detail pages have no "what needs you now" lead. Pending items (a journal waiting, a document to review, a locked grade) sit mid-page in a long scroll (3,000–5,200 px). (P1, H1) | The student dashboard's navy lead block, listing only the pending items with jump links. |
| U3 | Minor | Pills on every row, including "Approved" on 11 identical DTR rows. (P3) | Coloured status words; pills only where action is needed. |
| U4 | Minor | Notification and unread counts show twice (menu badge and bell). (P6) | Leave as is: it was set on purpose in the student pass (bell carries the number). |

### Company Supervisor: `/hte/trainees/[id]`

| # | Sev. | Issue | Proposed fix |
|---|---|---|---|
| U5 | Major | 11 approved days each have a full-size "Undo decision" button, and the 1 journal waiting for review is below them. No weekly totals, which is what supervisors sign. (H8, P1) | Lead block: "To review: N days, M journals". Pending first. Approved days grouped by week with totals. "Undo" becomes a small link. |
| U6 | Minor | Notifications read "Week of 2026-09-21" (B7). | Fixed by B7. |

### Practicum Adviser: `/faculty/students/[id]`

| # | Sev. | Issue | Proposed fix |
|---|---|---|---|
| U7 | Major | "Log a company visit" and "Adviser evaluation (P/F/C)" are open for a student who isn't placed yet (Bea: no company, no supervisor). (H5) | A notice: "Bea isn't placed with a company yet." Not a block, because the workflow is pending institutional source A3. **Owner decision.** |
| U8 | Minor | "Requirements (read only)" repeats the Progress checklist above it. (P6) | Fold it into Progress (file links on each document step). |
| U9 | Minor | Labels "HTE performance evaluation" and "Student's host evaluation" don't match the role names ("Company Supervisor", "Rate your company"). (H4) | "Company supervisor's evaluation" and "Student's rating of the company". |

### Practicum Coordinator

| # | Sev. | Issue | Proposed fix |
|---|---|---|---|
| U10 | Major | Student page, 4,556 px: every requirement shows its source line ("Source: 2016 Practicum Supervision IRR, Rev 01 · Unconfirmed…") and "Reviewed by: Not specified in the IRR". Workflow checklist and Requirements list the same documents twice. | Keep the source notes (working decision 2026-11-06) but fold them behind "Show sources". Hide "Not specified" lines. Lead block with pending reviews and the grade-lock status. **Owner decision on the fold.** |
| U11 | Major | Audit Log has no paging: 14,306 px on desktop, 49,255 px on a phone, and it grows with every save. | 50 rows per page, filter by action and person. |
| U12 | Minor | Endorsements, "Issued and closed": never-issued rows show "—" as their title, and the list has no grouping or limit. | Title "Student → Company". Group into Waiting / Issued / Closed. |
| U13 | Minor | Faculty Assignment shows "(matrix W-5)" and "2016 IRR" to coordinators. Advisers can't be changed from this page. | Plain wording. |
| U14 | Minor | Students list shows an "All programs" filter to a coordinator who has one program. | Show it to admins only. |

### OSPGE Staff

| # | Sev. | Issue | Proposed fix |
|---|---|---|---|
| U15 | Minor | MOA status and dates can be edited in two places (company form and MOA page). | The company form shows the MOA read-only with a link to the MOA page. **Owner decision.** |
| U16 | Minor | An expired MOA reads "Expires Nov 14, 2026" (past date). | "Expired Nov 14, 2026". |
| U17 | Minor | Latitude and longitude are typed by hand. | Leave as is for now (the map is optional). |

### Administrator

| # | Sev. | Issue | Proposed fix |
|---|---|---|---|
| U18 | Minor | Departments can only be added, not edited (known since Day 1). | Add an edit row. |

### Student (after the 2026-11-16 UX pass)

The previous review's points are built. What's left: B7 (raw dates in notifications), B9 (old grade), and the phone tab label "Requireme…" truncated (minor: "Docs"? owner's choice of word).
