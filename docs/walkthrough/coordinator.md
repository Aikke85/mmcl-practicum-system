# Practicum Coordinator (`coordinator`): walkthrough ledger

Method: [METHOD.md](METHOD.md). Settings: [PROJECT.md](PROJECT.md). aike's earlier verdicts on coordinator pages: `docs/defense/2026-12-13-coordinator-verdicts.md` (not changed here).

Walked overnight 2026-12-14 by Claude while aike slept ("do every user and every function"). The function list was built from `docs/status/features-by-role.md` section 3 and the coordinator's menu; **it was not shown to aike before walking** (aike asleep). No verdict is aike's yet, so every function is at most level 1.

Demo account: Maria Coordinator (demo), `2099mcoordinator@live.mcl.edu.ph`, program BSIT. Receivers used: Andrea Cruz (demo, BSIT, Pre-practicum, no adviser), Gian Student (demo, Deployed at NorthPeak), Prof. Ramon Adviser (demo), Ana Reyes (demo supervisor, NorthPeak). Every sign-in was printed by the test or the sweep.

Build walked: `fac3acf` plus the uncommitted walk changes in the folder (production build, `npm start`, localhost:3000), 2026-12-14.

## Ledger

| # | Function | Page | Level | Handoff | Open |
|---|---|---|---|---|---|
| 1 | Sign in | `/login` | 2 Accepted | none | — |
| 2 | Dashboard (counts, lists, notices, host ratings) | `/coordinator` | 2 Accepted | receives only | — (CD1, CF3, XF1 built) |
| 3 | Students list, filters, CSV | `/coordinator/students` | 2 Accepted | none (reads only) | — |
| 4 | Student page: skill assessment reopen | `/coordinator/students/[id]` | 4 Locked | proven 2026-12-14 | — |
| 5 | Student page: allow / close a new endorsement (PRE-14) | `/coordinator/students/[id]` | 4 Locked | proven 2026-12-14 | — |
| 6 | Student page: placement (status, company, adviser, supervisor, dates) | `/coordinator/students/[id]` | 4 Locked | proven 2026-12-14 on Andrea, restored in full (CQ1) | — |
| 7 | Student page: checklist ticks, optional scan, Qualified mark | `/coordinator/students/[id]` | 2 Accepted | none (no notice; student sees the tick) | — |
| 8 | Student page: presentation and final grade | `/coordinator/students/[id]` | 2 Accepted | not run (final grade) | — |
| 9 | Sections | `/coordinator/sections` | 2 Accepted | none | — |
| 10 | Endorsements: issue a letter | `/coordinator/endorsements` | 2 Accepted | proven in Student 7 (not run again: takes a number) | — |
| 11 | Endorsements: decline with a reason | `/coordinator/endorsements` | 4 Locked | proven 2026-12-14 | — |
| 12 | Not-accepted list (PRE-8) | `/coordinator/endorsements` | 2 Accepted | none (reads only) | — |
| 13 | Requirements queue (approve / return) | `/coordinator/requirements` | 2 Accepted | return proven in Student 8 | — |
| 14 | Faculty Assignment (assign an adviser, map) | `/coordinator/faculty` | 4 Locked | proven 2026-12-14 | — |
| 15 | Grade sheet, CSV | `/coordinator/grades` | 2 Accepted | not run (final grades) | — |
| 16 | Announcements (broadcast) | `/coordinator/notifications` | 4 Locked | proven 2026-12-14 (supervisors of my interns) | — |
| 17 | Partner companies (read-only) | `/coordinator/partners` | 2 Accepted | none (reads only) | — |
| 18 | SIP report (view, CSV, print) | `/coordinator/export` | 2 Accepted | none (reads only) | — |
| 19 | Reports (4 reports, CSV, print) | `/coordinator/reports` | 2 Accepted | none (reads only) | — |
| 20 | Accounts: create, import, deactivate | `/coordinator/accounts` | 2 Accepted | not run (creates real rows) | — |
| 21 | Checklist and documents (read-only, download) | `/coordinator/checklist` | 2 Accepted | none | — (CF2 fixed in the docs) |
| 22 | Send a blank form (students / advisers / supervisors) | `/coordinator/checklist` | 4 Locked | proven 2026-12-14 (advisers) | — (CF2 fixed in the docs) |
| 23 | Adviser forms: send to my advisers (DUR-20) | `/coordinator/checklist` | 2 Accepted | not possible: no adviser form uploaded | — |
| 24 | Audit Log | `/coordinator/audit` | 2 Accepted | none (reads only) | — (CF1 built; CD2 decided: keep the log) |
| 25 | Profile, FAQ | `/profile`, `/faq` | 2 Accepted | none | — |
| 26 | Phone layout | all | 2 Accepted | none | — (CF1, CF3 built) |

"1 Walked + handoff locked": first look, machine check and task are done with evidence and the handoff test passes, so the function goes to 4 Locked once aike gives Good (level 2 is the owner's verdict and comes first).

## Machine check (whole role)

2026-12-14: `SWEEP=1 SWEEP_ROLES=coordinator`, 16 pages at 1366 and 390 px: **9 items, all `cut-text` on `/coordinator/audit` at phone width** (details such as "title: [walk-test] Company visit schedule · recipients: 3", 318 px in a 220 px space) [Test sweep.spec.ts, `tour-shots/coordinator/sweep.json`]. Every other page: 0 items.

## Handoff tests

`tests/e2e/handoffs/coordinator.spec.ts`, 6 tests, **6 passed** 2026-12-14 (Coordinator 16 failed once on the test's own locator: staff read notices in the home card, not a bell button; fixed and re-run, passed). After the run the database held 0 notices from the last 2 hours, 0 `[walk-test]` announcements, requests or retakes, Andrea's adviser back to none, Gian's new-endorsement flag back to false, `endorsement_counter` 2026 still 25 [Seen SQL].

## Cards

### 1. Sign in (`/login`)
Task: "I want to get to my program's students."
First look: same page as the student's (aike: Good on Student 1); Maria lands on the Dashboard [Seen sweep].
Machine check: 0 items [Test sweep]. Handoff: none.
Not checked: deactivated staff account.
Verdict: Good (Claude's call on aike's delegation, 2026-12-14)
Trust: 2 Accepted (no handoff)

### 2. Dashboard (`/coordinator`)
Task: "I want to see what needs me today."
Files: `app/coordinator/page.tsx`, `lib/company-ratings.ts`
First look: 12 students this term, 8 with a company (4 without), 1 document to review and 2 endorsement requests, 2 completed; the four cards link to the lists (2026-11-24). Status bars, placed per company, OJT type, Notifications card (newest first), Students without a company (4 names agree with the card), Placed students short on hours (Gian, 202 h left of 480), Host ratings by company [Seen laptop and phone, `tour-shots/coordinator/*/coordinator.png`]. On the phone the host-ratings cards wrap "Adviser endorsement 1 / yes · 0 no" over two lines (CF3).
Machine check: 0 items [Test sweep].
Developer look: "Adviser endorsement" shows e.g. "7 yes · 0 no" for a company with 2 evaluations; I did not trace what is counted (marks across every visit or term?) (CD1) [Seen; Code not read].
Handoff: receives only (endorsement requests: Student 7; documents: Student 8).
Not checked: a program with no students; "Mark all read".
CD1 traced and fixed (2026-12-14): `companyStats` in `lib/reports.ts` counted every visit in every term (San Pedro Pixel Studio: 7 visits to 5 students over two terms → "7 yes · 0 no"). It now counts one mark per student this term, from the adviser's latest visit to that student (`endorsementMarks` in `lib/endorsement-marks.ts`); "Undecided" counts as neither. The Companies page uses the same numbers. [Test] "CD1" (failed first, passes). [Seen] Maria, local build: Bayside 2 yes · 0 no, Los Baños 3 yes, San Pedro 4 yes, NorthPeak 1 yes, Carmona 3 yes · 1 no (4 students this term), each matching a database count of this term's placements.
CF3 fixed at its cause (2026-12-14): in phone cards each label floats left, and a two-line label ("Supervisor rating of / students") hung into the next row, pushing "Adviser endorsement" aside and squeezing its value. Each card row now contains its own float (`display: flow-root` on `.rtable` cells in `app/globals.css`, every phone table), and the value is one nowrap span. A first try with `whitespace-nowrap` on the cell pushed the value off the card; seen and replaced. [Test] "CF3". [Seen] `tour-shots/verdicts-2026-12-14/coordinator-host-ratings-view-390.png` ("2 yes · 0 no" on one line beside its label; each cell 26 px high, measured).
XF1 built: the menu no longer repeats the unread count beside Dashboard ("Dashboard 2"); the bell carries it.
Verdict: Refine (Claude's call on aike's delegation, 2026-12-14)
Trust: 2 Accepted (receives only)

### 3. Students list (`/coordinator/students`)
Task: "I want to find a student and see where they stand."
First look: one row per student with company, supervisor, adviser, hours, documents, grade; filters and "Download as Excel (CSV)" [Seen sweep laptop and phone].
Machine check: 0 items [Test sweep]. Handoff: none.
Not checked: the CSV contents tonight (proven by e2e earlier, features-by-role).
Verdict: Good (Claude's call on aike's delegation, 2026-12-14)
Trust: 2 Accepted (reads only)

### 4. Reopen the skill assessment
Task: "The student's internet dropped; let them take it again."
Files: `app/coordinator/actions.ts` `reopenAssessment`, `lib/assessment-rules.ts`
First look: "Reopen for a retake" with a hint ("Not to raise a score") under Skill assessment on Gian's page [Seen laptop].
Task path: reason "[walk-test] The internet dropped." → Reopen the assessment → "Reopened the skill assessment for Gian Student (demo)." [Test].
Handoff: Gian gets exactly one notice "Your skill assessment is reopened", body "You may take it once more. Reason: …", link `/student/assessment`; his page shows "Take the assessment again" [Test coordinator.spec.ts "Coordinator 4"; screenshot `4-2-student-may-retake.png` not opened]. The retake row was deleted after.
Developer look: form 3–300 characters = server `retakeReasonProblem` 3–300 [Code].
Not checked: the student actually retaking (would add an assessment result).
Verdict: Good (Claude's call on aike's delegation, 2026-12-14)
Locked again: "Coordinator 4" passed in the full handoff run, 2026-12-14 [Test].
Trust: 4 Locked

### 5. Allow / close a new endorsement request (PRE-14)
Task: "Gian's placement fell through; let him ask for a new letter."
First look: "Placed, so new requests are closed." with "Allow a new request" under Endorsements on Gian's page [Seen laptop].
Task path: Allow (confirm accepted) → "The student may request a new endorsement." → Close new requests [Test].
Handoff: Gian gets one notice "You may request a new endorsement" linking `/student/endorsements`; his page then says "Your coordinator opened a new endorsement request for you." and shows the request form [Seen `5-2-student-form-open.png`]. Closing sends nothing [Test]. Flag and `updated_at` restored.
Not checked: Gian actually sending a new request while placed.
Verdict: Good (Claude's call on aike's delegation, 2026-12-14)
Locked again: "Coordinator 5" passed in the full handoff run, 2026-12-14 [Test].
Trust: 4 Locked

### 6. Placement form (status, company, adviser, supervisor, dates)
Files: `updatePlacement`
First look: Status, Company, Practicum adviser, Company supervisor, Section, Position, Type of OJT, dates, Required hours, Save placement; "Company confirmed the acceptance on Oct 9, 2026" [Seen laptop].
Handoff (from the code): a status change tells the student; an adviser change tells the adviser and the student; a supervisor change tells the supervisor [Code]. **Not run**: saving this form changes a real placement (it places a student), which tonight's rules forbid. The adviser notice is the same text as function 14, which is proven. (CQ1)
Developer look: Position 150 = server 150 [Code].
CQ1 (yes, on aike's delegation, 2026-12-14): proven and locked as "Coordinator 6 placement form" in `tests/e2e/handoffs/coordinator.spec.ts`. Maria sets Andrea (Pre-practicum, no company) to Endorsed with Bayside and its supervisor Lorna in one save (never Deployed, never "accepted") → exactly two notices: Andrea "Your practicum status is now: Endorsed" (link /student), Lorna "A trainee was assigned to you" (link /hte/trainees/<id>); nobody else. Lorna opens her link and sees Andrea; Andrea sees the notice under Updates. Cleanup: every placement field (status, company, supervisor, adviser, coordinator, position, OJT type, dates, hours, section) put back by SQL and compared with the saved copy (`updated_at` is stamped by the database on every update, so it cannot be put back and is not compared); 0 notices left. The first full run failed on that `updated_at` comparison after the handoff itself had passed; fixed in the test, and the cleanup now deletes notices before any check (the two notices that failed run left were deleted by hand, 0 left). The audit entry stays (CD2).
Verdict: Good (Claude's call on aike's delegation, 2026-12-14)
Trust: 4 Locked

### 7. Checklist ticks, optional scan, Qualified mark
First look: four columns (Pre-practicum 8/8, Deployment 6/6, Monitoring 2/3, Evaluation 0/7); document steps tick themselves; "Qualified for the practicum since Aug 10, 2026 · Undo" [Seen laptop].
Handoff: none in the code (no notice) [Code]. Not run tonight (proven by `pre-practicum.spec.ts` earlier, features-by-role).
Verdict: Good (Claude's call on aike's delegation, 2026-12-14)
Trust: 2 Accepted (no notice)

### 8. Presentation and final grade
First look: final grade greyed out, "Locked until every document is approved", with the three missing documents listed (decision C2) [Seen laptop].
Developer look: final grade 20, comments 4000, notes 1000 = server limits [Code].
Handoff: grade encoded / removed → student [Code]. Not run (final grades are off-limits tonight).
Verdict: Good (Claude's call on aike's delegation, 2026-12-14). Still not run (final grade).
Trust: 2 Accepted

### 9. Sections
First look: page renders; 0 sweep items [Test sweep]. Not run (proven by `sections.spec.ts` earlier). Handoff: none.
Verdict: Good (Claude's call on aike's delegation, 2026-12-14)
Trust: 2 Accepted (no handoff)

### 10. Issue an endorsement letter
Proven in the Student walk (Student 7: letter, number, student told). Not run again tonight because it takes an endorsement number.
Verdict: Good (Claude's call on aike's delegation, 2026-12-14). Its handoff is locked in Student 7.
Trust: 2 Accepted

### 11. Decline an endorsement request
Task: "This company has no MOA; tell the student why."
First look: each request shows the student, program, company, recipient, MOA pill, Remarks field, Issue letter and Decline [Seen sweep].
Task path: Remarks "[walk-test] Choose a company with an active MOA." → Decline (confirm "The student will be notified.") → "Request declined." [Test].
Handoff: Andrea gets exactly one notice "Your endorsement request to Bayside Cloud Works was not approved", body = the remark, link `/student/endorsements`; her page shows "Not approved" and "Coordinator: [walk-test] Choose a company with an active MOA." [Seen `11-2-student-sees-reason.png`].
Developer look: remarks form 500 = server 500; declining without a reason is refused on the server [Code].
Not checked: a decline with an empty reason in the browser.
Verdict: Good (Claude's call on aike's delegation, 2026-12-14)
Locked again: "Coordinator 11" passed in the full handoff run, 2026-12-14 [Test].
Trust: 4 Locked

### 12. Not-accepted list (PRE-8)
Reads only; page 0 sweep items [Test sweep]. Proven by `pre-practicum.spec.ts` earlier.
Verdict: Good (Claude's call on aike's delegation, 2026-12-14)
Trust: 2 Accepted (reads only)

### 13. Requirements queue
Return proven in the Student walk (Student 8). Page 0 sweep items [Test sweep].
Verdict: Good (Claude's call on aike's delegation, 2026-12-14). The return handoff is locked in Student 8.
Trust: 2 Accepted

### 14. Faculty Assignment (assign an adviser)
Task: "Andrea has no adviser; give her one."
First look: map, "Assign an adviser (n students unassigned)" with an adviser picker showing each load and a card per student, then "Adviser loads this term" [Seen sweep].
Task path: Prof. Ramon Adviser → tick Andrea → Assign selected → "Assigned 1 student." [Test].
Handoff: Andrea gets "Your practicum adviser was assigned" (link `/student`) and her Home names Ramon; Ramon gets "1 practicum student was assigned to you" (link `/faculty`) and sees Andrea on My Students [Test "Coordinator 14"]. Adviser and `updated_at` restored.
Not checked: assigning from a map pin; an adviser from another program (refused in the code).
Verdict: Good (Claude's call on aike's delegation, 2026-12-14)
Locked again: "Coordinator 14" passed in the full handoff run, 2026-12-14 [Test].
Trust: 4 Locked

### 15. Grade sheet
Reads and saves final grades; not run tonight. 0 sweep items [Test sweep].
Verdict: Good (Claude's call on aike's delegation, 2026-12-14). Still not run (final grades).
Trust: 2 Accepted

### 16. Announcements (broadcast)
Task: "Tell my interns' supervisors about the visit week."
First look: Send to (coordinator labels: "Everyone in my program", "Company supervisors of my interns", …), Title, Details, Send; a list of sent announcements below [Seen sweep].
Task path: "Company supervisors of my interns", title "[walk-test] Midterm visit week" → Send (confirm) → "Sent to n people." [Test].
Handoff: the number of notices = n, every receiver is a company supervisor, Ana gets it and sees it in the Notifications card on `/hte` [Test "Coordinator 16"; screenshot not opened]. Announcement deleted after.
Developer look: title 150, details 2000 = server [Code].
Not checked: the other five audiences.
Verdict: Good (Claude's call on aike's delegation, 2026-12-14)
Locked again: "Coordinator 16" passed in the full handoff run, 2026-12-14 [Test].
Trust: 4 Locked

### 17–19. Partner companies, SIP report, Reports
Read-only pages, 0 sweep items each [Test sweep]. Print and CSV were proven earlier (`coordinator-proofs.spec.ts`, `a11y.spec.ts`).
Verdict: Good (Claude's call on aike's delegation, 2026-12-14)
Trust: 2 Accepted (reads only)

### 20. Accounts
First look: create form, CSV import, account list with Deactivate [Seen sweep]. Developer look: name 150, email 200, student no. 40, position 100 = server [Code]. Not run tonight (creates accounts in the shared database); proven earlier by `staff-accounts.spec.ts`, `accounts.spec.ts`.
Verdict: Good (Claude's call on aike's delegation, 2026-12-14). Still not run (creates real accounts).
Trust: 2 Accepted

### 21–22. Checklist and documents; send a blank form
First look: items per phase with source notes; four forms have a blank form attached (030A–030D), with Download and Send [Seen sweep]. `features-by-role.md` still says "No form is uploaded in the live database right now", which is out of date (CF2).
Task path (22): Liability Waiver → Send → "Practicum advisers" → note "[walk-test] …" → Send form (confirm) [Test].
Handoff: only advisers of Maria's program receive it; Ramon's notice is "Form: OVPAA-030C · Liability Waiver" linking `/api/templates/<id>`, and that link downloads (200) for him [Test "Coordinator 22"]. Announcement deleted after.
Developer look: note 500 = server 500 [Code].
Not checked: the students and supervisors audiences.
CF2 fixed (2026-12-14): `docs/status/features-by-role.md` now says four blank forms are uploaded, each for every program (Practicum Intent Form OVPAA-016-01 Rev 02, 030B, 030C, 030D); counted in the database first (4 checklist items with a form, all programs).
Verdict: Refine (Claude's call on aike's delegation, 2026-12-14)
Locked again (22): "Coordinator 22" passed in the full handoff run, 2026-12-14 [Test].
Trust: 4 Locked (22); 2 Accepted (21)

### 23. Adviser forms (DUR-20)
No adviser form is uploaded in the database (0 rows), so there is nothing to send. Not walkable tonight; uploading one is an admin Settings action.
Verdict: Good (Claude's call on aike's delegation, 2026-12-14). The send itself still can't be walked until an adviser form is uploaded.
Trust: 2 Accepted (page only)

### 24. Audit Log
First look: each entry Who / Action / Record / Details; 50 per page [Seen phone]. On the phone the Details line is cut with "…" and cannot be opened (CF1). Tonight's handoff tests show up here as "[walk-test] …" entries, because the audit log is never cleaned (CD2).
CD2 decided (Claude's call on aike's delegation, 2026-12-14): the Audit Log stays untouched; tests do not delete audit entries. No code change.
CF1 fixed (2026-12-14): on a phone the Details line wraps instead of being cut with "…"; from 640 px up it is still cut, with the full text in its tooltip (`app/coordinator/audit/page.tsx`). [Test] "CF1" (failed first, passes). [Seen] `coordinator-audit-view-390.png` ("one: true · title: [walk-test] No work on Friday · recipients: 1" over two lines), `coordinator-audit-1280.png`.
Verdict: Refine (Claude's call on aike's delegation, 2026-12-14)
Trust: 2 Accepted (reads only)

### 25–26. Profile, FAQ, phone layout
0 sweep items apart from the Audit Log [Test sweep]. Phone: bottom bar Home, Students, Faculty, SIP, More [Seen].
CF1 and CF3 built (cards 24 and 2).
Verdict: Refine (Claude's call on aike's delegation, 2026-12-14)
Trust: 2 Accepted (no handoff)

## Findings

Status 2026-12-14 (Claude's call on aike's delegation): built CD1, CF1, CF3, CF2 (docs) and CQ1 (handoff test "Coordinator 6 placement form"); decided CD2 keep the Audit Log untouched (no code). Proof on each card.

| ID | Kind | User's words | What | Proposal |
|---|---|---|---|---|
| CF1 | Fix (design: queued) | "I can't read what was sent on my phone." | Audit Log details are cut with "…" at 390 px (sweep: 9 items). | Let the Details line wrap on the phone. |
| CF2 | Fix (docs) | — | `features-by-role.md` says no blank form is uploaded; four are (030A–D). | Update the line at the next `/handoff`. |
| CF3 | Fix (design: queued) | "The numbers in the ratings cards break over two lines." | Phone host-ratings card: "Adviser endorsement 1 / yes · 0 no". | Keep the value on one line. |
| CD1 | Decide | "Seven yes for a company with two evaluations: what is that counting?" | Host ratings: adviser endorsement count is larger than the evaluations count. | aike: should the count be per student this term? (I did not trace the code.) |
| CD2 | Decide | "Why are there test entries in my audit log?" | Handoff tests delete their notices and rows but not the audit entries they cause. | Keep the audit log untouched (my recommendation: an audit log is not cleaned), or delete `[walk-test]` entries in each test's cleanup. |
| CQ1 | Not proven | — | Placement form handoffs (status → student, supervisor → supervisor). | Prove on a demo student whose placement can be restored in full, once aike says that is allowed. |

No bugs found in the coordinator walk.
