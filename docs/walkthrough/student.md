# Student Intern (`student`): walkthrough ledger

Method: [METHOD.md](METHOD.md). Settings: [PROJECT.md](PROJECT.md). History: the first walk, before this system, is recorded in [2026-12-12-student-verdicts.md](../defense/2026-12-12-student-verdicts.md) (aike's verdicts and every Refine).

## Ledger

Every function has aike's verdict from the first walk, so each starts at **2 Accepted**. No handoff has yet been proven by signing in as the receiver, so none is at level 3 or 4. The first walk predates the `Files:`/`Walked at:` lines, so the drop-back check starts when each function is next walked.

| # | Function | Page | Level | Handoff | Next |
|---|---|---|---|---|---|
| 1 | Sign in | `/login` | 2 Accepted | none | — |
| 2 | Home | `/student` | 2 Accepted | none (reads only) | — |
| 3 | Notifications (bell) | header | 2 Accepted | receives only | — |
| 4 | Profile | `/student/profile` | 2 Accepted | none | — |
| 5 | Skill assessment | `/student/assessment` | 2 Accepted | none in code | — |
| 6 | Companies | `/student/companies` | 2 Accepted | none (reads only) | — |
| 7 | Endorsements | `/student/endorsements` | 3 Proven | proven 2026-12-14 | — (D2 decided) |
| 8 | Requirements | `/student/requirements` | 3 Proven | proven 2026-12-14 | — (D4 decided) |
| 9 | Daily time record | `/student/reports` | 3 Proven | proven 2026-12-14 | — (D5 decided) |
| 10 | Weekly journal | `/student/reports` | 3 Proven | proven 2026-12-14 | — |
| 11 | Rate your company | `/student/evaluation` | 3 Proven | proven 2026-12-14 | — (F3 fixed, D6 decided) |
| 12 | FAQ | `/faq` | 2 Accepted | none | — |
| 13 | Phone layout | all | 2 Accepted | none | — |

Functions with no handoff reach level 3 once re-walked against the current code (steps 1–5), since "no handoff" counts as proven.

## Cards to complete (functions that send something)

Receivers below are what the code does today ([Code] `app/student/actions.ts`, read 2026-12-13); who *should* receive it is asked at step 4. "Program staff" is `staffUserIdsFor(program)`: the program's coordinators plus every admin (`lib/practicum.ts`).

### 7. Endorsements (`/student/endorsements`)
Task: "I want my coordinator to send a letter to the company I chose."
Files: `app/student/endorsements/`, `app/student/actions.ts` (`requestEndorsement`, `withdrawEndorsement`, `reportEndorsementOutcome`)
Files: also `components/practicum/EndorsementForm.tsx`, `app/coordinator/endorsements/page.tsx`, `decideEndorsement` in `app/coordinator/actions.ts`, `lib/receivers.ts`, `endorsementRequestReceivers` in `lib/practicum.ts`, `lib/endorsement-slots.ts`
Walked at: fac3acf (plus the uncommitted receiver change below), 2026-12-13/14
States: nothing yet — Andrea | requested — Dominic | issued — Bea | at the 3-request limit — Elle | not accepted — Felix (BSCS) | placed, locked — Gian | gaps: withdrawn and declined (not walked); placed with a new request allowed (no demo student)
First look: Andrea sees the request form first, then "Your requests"; clear [Seen tour-shots/walk-student-7/andrea-laptop.png]. Elle (3 open) sees the whole form greyed out as the first thing on laptop and phone; what she can do (answer "Did the company accept you?" to free a slot) is below the fold, and the page does not say how to free one (F1) [Seen elle-laptop.png, elle-phone.png]. Gian (placed) sees his history first, "Request another endorsement" folded [Seen gian].
Machine check: 2026-12-14: sweep `/student/endorsements` → 0 items [Test sweep.spec.ts].
Task path: Endorsements → choose company (location, addressee and position fill in from the company's contact) → Address the letter to → Send request → "Endorsement request sent to your coordinator." and the row shows Requested → (after issue) View letter + "Did the company accept you?" Yes, accepted / Not accepted → row shows Not accepted by company [Seen 7-1, 7-3 screenshots]. Wrong input: server checks name, location, limit (form keeps what was typed) [Code requestEndorsement].
Handoff: should reach the program's coordinators only; the admin only when the program has no coordinator (aike 2026-12-14, D1; was coordinators + every admin) | code sends to: request → coordinators (fallback admin) [Code lib/receivers.ts, Test endorsement-receivers.test.ts]; issue / decline → the student [Code decideEndorsement]; outcome → coordinators + every admin (`staffUserIdsFor`, not changed) [Code]; withdraw → no notice [Code] | proven 2026-12-14: Andrea requested → Maria got "Endorsement request from Andrea Cruz (demo)", the admin got nothing, Maria saw it on Endorsements and issued END-2026-0026 → Andrea got "Your endorsement letter to Bayside Cloud Works is ready", saw Letter issued + View letter, answered Not accepted → Maria got the outcome notice and saw "Not accepted by company" in Letters issued [Seen tour-shots/handoffs/student/7-1…7-4, Test handoffs/student.spec.ts] | cleanup: request row deleted, Andrea's placement back to pending / no company, all test notices deleted, 0 left (checked in the database after the run).
Developer look: server limits equal the form (company 200, location 300, name 150, position 150, remarks 500) [Code lib/schemas.ts, EndorsementForm.tsx]. Issuing uses the next letter number for good: the counter (`endorsement_counter`) is at 26 and the next real letter is END-2026-0027; each later run of the handoff test uses one more number. On the coordinator's Letters issued table at 1280 px the reference wraps ("END-2026-" / "0026") [Seen 7-4] (F2). The outcome notice still goes to every admin, unlike the request (D2).
Findings: F1 Elle's greyed form comes first and does not say how to free a slot; F2 the reference number wraps in Letters issued; D1 who gets a new request (decided: coordinators only, built); D2 should the outcome notice also skip the admin?; D3 a test run used a real letter number (solved 2026-12-14: the test now puts `endorsement_counter` back; re-run passed, counter 25, 0 notices, 0 test rows).
Verdict (owner): Refine — "Refine, fix F1 and F2" (2026-12-14)
Fixed 2026-12-14: F1 — at the limit the form is left out; an amber note comes first ("You have 3 open requests, the most allowed at a time. To ask for another, withdraw a request that is still waiting, or answer "Did the company accept you?" on a letter you were given."), naming only the ways that apply, then Your requests [Seen tour-shots/walk-student-7/after/elle-laptop.png, elle-phone.png; Test endorsement-page.test.ts]. Andrea (room left) unchanged [Seen after/andrea-laptop.png]. F2 — reference, issued date and View letter stay on one line [Seen after/maria-laptop.png; Test endorsement-page.test.ts]. Sweep after the fix: 0 items [Test].
Locked: `tests/endorsement-page.test.ts` 5 passed (F1, F2) [Test]; `tests/e2e/handoffs/student.spec.ts` "Student 7 endorsement…" 1 passed 2026-12-14 [Test]; `tests/endorsement-receivers.test.ts` 3 passed [Test]
Re-run after F1/F2: passed 2026-12-14 [Test]. Not checked: withdraw and decline paths by hand (code read only); "Yes, accepted" (it places the student; avoided); the letter page itself (only the link was seen); phone width for the coordinator; the bell list's wording on screen (checked in the database, not in the bell).
Trust: 3 Proven; D2 decided 2026-12-14, aike: "Coordinators only"; built: coordinators, admin only when a program has none (`programNoticeReceivers`); proven: the handoff test checks the admin gets nothing, 15 passed

### 8. Requirements (`/student/requirements`)
Task: "I want to hand in my documents and fix the ones that come back."
Files: `app/student/requirements/`, `components/practicum/StudentRequirements.tsx`, `app/student/actions.ts` (`uploadSubmission`), `reviewSubmission` in `app/coordinator/actions.ts`
Walked at: fac3acf + uncommitted walk changes, 2026-12-14
Handoff: code sends to: upload → program staff (coordinators + every admin), link `/coordinator/requirements` [Code]; approve / return → the student, link `/student/requirements` [Code] | proven 2026-12-14: Andrea uploaded "Resume with recent photo" → Maria got "Andrea Cruz (demo) submitted Resume with recent photo", found it on Requirements, returned it with a remark → Andrea got "…was returned for resubmission" and saw the remark on the document [Seen tour-shots/handoffs/student/8-1…8-3, Test handoffs/student.spec.ts "Student 8"] | cleanup: submission rows and the encrypted file in storage deleted, 0 notices left (checked in the database).
Findings: D4 the upload notice also reaches every admin (same question as D1/D2).
Not checked: first look and machine check re-run (first walk's verdict stands); approve path and v2 re-upload by hand (the lifecycle test covers them [Test lifecycle.spec.ts]).
Trust: 3 Proven; D4 decided 2026-12-14, aike: "Coordinators only"; built: coordinators, admin only when a program has none (`programNoticeReceivers`); proven: the handoff test checks the admin gets nothing, 15 passed

### 9. Daily time record (`/student/reports`)
Task: "I want to log today's hours so my supervisor can approve them."
Files: `app/student/reports/`, `components/practicum/DtrForm.tsx`, `app/student/actions.ts` (`addTimeRecord`), `reviewTimeRecord` in `app/hte/actions.ts`, `components/practicum/SupervisorReviewForm.tsx`
Walked at: fac3acf + uncommitted walk changes, 2026-12-14
Handoff: code sends to: save a day → **no notice** [Code]; supervisor reject → the student, with the reason [Code]; approve → no notice [Code] | proven 2026-12-14: Gian saved a free day (08:00–17:00) → 0 notices sent → the supervisor (Ana Reyes, northpeak) found it under "Days to review" and in "Needs you now: Review 6 days of time record", rejected it with a reason → Gian got "Your time record for … was rejected" and saw the reason [Seen 9-1…9-3, Test "Student 9"] | cleanup: the day deleted, 0 notices left.
Findings: D5 should a saved day notify the supervisor? (Today the supervisor sees a count under "Needs you now"; a notice per day could flood the bell.)
Not checked: approve by hand (approving adds hours); attendance marks.
Trust: 3 Proven; D5 decided 2026-12-14, aike: keep it (no notice per saved day; the supervisor's "Needs you now" count and the weekly journal notice are the reminders). No code change; the handoff test already checks that a saved day sends nothing.

### 10. Weekly journal (`/student/reports`)
Task: "I want to send this week's journal."
Files: `app/student/reports/`, `components/practicum/JournalForm.tsx`, `app/student/actions.ts` (`submitJournal`), `verifyJournal` in `app/hte/actions.ts`, `reviewJournal` in `app/faculty/actions.ts`
Walked at: fac3acf + uncommitted walk changes, 2026-12-14
Handoff: code sends to: submit → the supervisor; the adviser only when there is no supervisor, otherwise when the supervisor approves (adviser walk A4, intended) [Code] | proven 2026-12-14, four roles: Gian submitted this week → the supervisor was told and the adviser was not → the supervisor approved → Ramon got "Gian Student (demo)'s weekly journal is ready for your review", found it and acknowledged it → Gian got "…was acknowledged" [Seen 10-1…10-4, Test "Student 10"] | cleanup: the week deleted, 0 notices left.
Findings: none new.
Not checked: supervisor reject and adviser return paths by hand (code read only); a placement with no supervisor.
Trust: 3 Proven

### 11. Rate your company (`/student/evaluation`)
Task: "I want to rate the company I trained at."
Files: `app/student/evaluation/`, `components/practicum/RatingForm.tsx`, `app/forms/030k/`, `app/student/actions.ts` (`submitHostEvaluation`)
Walked at: fac3acf + uncommitted walk changes, 2026-12-14
Handoff: code sends to: the adviser (link `/faculty/students/<placement>`) and program staff, coordinators + every admin (link `/coordinator/students/<placement>`) [Code; no link before F3] | proven 2026-12-14: Gabriel (BSIT, not rated yet) answered every statement and sent → the notice went to faculty, coordinator and admin, link null; Maria got "Gabriel Tan (demo) submitted the host evaluation" and opened his student page [Seen 11-1, 11-2, Test "Student 11"] | re-proven after F3, 2026-12-14: each notice carries its role's link (adviser `/faculty/…`, coordinator and admin `/coordinator/…`), and Maria clicked the notice on her home and landed on Gabriel's page [Seen 11-2, Test "Student 11", 1 passed] | cleanup: the rating deleted, 0 notices left (checked in the database).
Findings: F3 the notice had no link, so clicking it in the bell led nowhere. aike 2026-12-14: "Add link". Fixed: adviser → `/faculty/students/<placement>`, staff → `/coordinator/students/<placement>` [Test endorsement-page.test.ts "F3", failed before the change]. D6 should the admin get it?
Not checked: the adviser clicking the notice (its link is checked, not clicked); that the rating itself shows on the coordinator's and adviser's pages; the 030K copy.
Trust: 3 Proven; F3 fixed and re-proven; D6 decided 2026-12-14, aike: "Coordinators only"; built: coordinators, admin only when a program has none (`programNoticeReceivers`); proven: the handoff test checks the admin gets nothing, 15 passed
