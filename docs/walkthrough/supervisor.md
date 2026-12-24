# Company Supervisor (`hte`): walkthrough ledger

Method: [METHOD.md](METHOD.md). Settings: [PROJECT.md](PROJECT.md). Earlier walk, before this system: `docs/changes/2026-12-10-supervisor-hand-walk.md` (H1–H4, fixed).

Walked overnight 2026-12-14 by Claude while aike slept. The function list was built from `docs/status/features-by-role.md` section 4 and the supervisor's menu; **it was not shown to aike before walking**. No function has aike's verdict, so every one is at level 1.

Demo account: Ana Reyes (demo supervisor), `northpeak@example.com`, NorthPeak Software Solutions. Her only trainee this term: Gian (Deployed, 278 / 480 h, 5 days and 1 journal waiting). Every sign-in was printed by the test or the sweep.

Build walked: `fac3acf` plus the uncommitted walk changes (production build, localhost:3000), 2026-12-14.

## Ledger

| # | Function | Page | Level | Handoff | Open |
|---|---|---|---|---|---|
| 1 | Sign in | `/login` | 2 Accepted | none | — |
| 2 | My trainees (home) | `/hte` | 1 Walked | none (reads only) | HF1 built (aike 2026-12-14), XF1 built; Good waits for aike |
| 3 | Notifications | header, `/hte` | 2 Accepted | receives only | — (XF1 built) |
| 4 | Confirm acceptance | `/hte` | 4 Locked | proven 2026-12-14 | — (HD1 decided) |
| 5 | Trainee page (read) | `/hte/trainees/[id]` | 2 Accepted | none (reads only) | — |
| 6 | Review a day (approve / reject) | `/hte/trainees/[id]` | 4 Locked | proven 2026-12-14 (approve here, reject in Student 9) | — (HF3 built) |
| 7 | Approve all days | `/hte/trainees/[id]` | 2 Accepted | no notice | — |
| 8 | Attendance (late / absent) | `/hte/trainees/[id]` | 4 Locked | proven 2026-12-14 | — |
| 9 | Weekly journal review | `/hte/trainees/[id]` | 4 Locked | proven 2026-12-14 (reject here, approve in Student 10) | — |
| 10 | Performance evaluation | `/hte/trainees/[id]` | 4 Locked | proven 2026-12-14 | — (HD1 decided) |
| 11 | Announcements (all or one) | `/hte/announcements` | 4 Locked | proven 2026-12-14 | — (HF2 built) |
| 12 | Profile (contact number) | `/profile` | 2 Accepted | none | — |
| 13 | FAQ | `/faq` | 2 Accepted | none | — |
| 14 | Phone layout | all | 2 Accepted | none | — |

"1 Walked + handoff locked": steps 1–5 and 9 done with evidence, the handoff test passes; it becomes 4 Locked when aike says Good.

## Machine check (whole role)

2026-12-14: `SWEEP=1 SWEEP_ROLES=hte`, every supervisor page (5) at 1366 and 390 px: **0 items** [Test sweep.spec.ts, `tour-shots/hte/sweep.json`].

## Handoff tests

`tests/e2e/handoffs/supervisor.spec.ts`, 6 tests, all passed 2026-12-14 (one by one after a locator fix in test 6; the fix was in the test, not the app). Database checked after: 0 notices from the runs, 0 `[walk-test]` rows, Gian still has 40 days and no performance evaluation, his acceptance date back at 2026-10-09.

## Cards

### 1. Sign in
Task: "I want to see my trainees."
First look: lands on My Trainees [Seen sweep]. Same sign-in page as every role.
Not checked: wrong password; a supervisor with two companies (not possible: one company per account).
Verdict: Good (Claude's call on aike's delegation, 2026-12-14)
Trust: 2 Accepted (no handoff)

### 2. My trainees (`/hte`)
Task: "I want to know what my trainees need from me."
Files: `app/hte/page.tsx`
Walked at: fac3acf, 2026-12-14
States: trainee with items waiting — Gian | gaps: no trainees; a trainee not yet confirmed (made by test 4); two or more trainees
First look: "6 items are waiting for your review (time records and journals)" agrees with "To review 6" (5 days + 1 journal) [Seen laptop and phone, `tour-shots/hte/*/hte.png`]. The menu badge beside My Trainees reads **1** (it counts unread notices), right next to "6 items are waiting" (XF1). On the laptop the Notifications column squeezes the table: "Gian / Student / (demo)" on three lines, "278.0 / 480" on two (HF1). Phone: one card per trainee, readable [Seen].
Machine check: 0 items [Test sweep].
Handoff: none (reads only).
Developer look: "To review" uses the same rule as the trainee page (a week the adviser closed is not counted) [Code].
Findings: HF1, XF1.
Not checked: a supervisor with many trainees.
Fix (XF1, 2026-12-14, every role): the menu no longer shows the unread count "1" beside My Trainees next to "6 items are waiting"; the bell carries the number (`quietBadge: true` for every role in `components/layout/RoleShell.tsx`). [Test] "XF1" (failed first, passes). [Seen] Ana, local build, `tour-shots/verdicts-2026-12-14/hte-home-1280.png`, `hte-home-390.png`: no menu badge, bell "1".
HF1 (Notifications column squeezing the list): aike 2026-12-14, "Do what you recommend". Built as the adviser's AD3: the column left `/hte`, the bell opens the unread notices, "See all updates" opens the new `/hte/updates` [Code `app/hte/page.tsx`, `app/hte/updates/page.tsx`, `PortalLayout.tsx`] [Test `tests/walk-staff-verdicts.test.ts` "HF1 …", failed first, then passed] [Seen `tour-shots/verdicts-2026-12-14/hf1-hte-home-1280.png`, `hf1-hte-home-390.png`, `hf1-hte-bell-1280.png`, `hf1-hte-updates-1280.png`: the table has the full width, "Gian Student (demo)" and "278.0 / 480" on one line]. Not checked: Mark all read from the bell (it changes the demo account's read state).
Verdict: Refine for XF1 and HF1 (Claude's call on aike's delegation; HF1 aike 2026-12-14); both built.
Trust: 1 Walked (fixes built and seen; aike's Good on the result at 7 pm makes it 2)

### 3. Notifications
First look: "Gian Student (demo) submitted a weekly journal", week on the next line, newest first [Seen].
Handoff: receives only (from the student's journal: proven in Student 10).
XF1 built (see card 2): the bell is the one place with the count.
Verdict: Refine (Claude's call on aike's delegation, 2026-12-14)
Trust: 2 Accepted (receives only)

### 4. Confirm acceptance (`/hte`, Acceptance column)
Task: "I want to tell the school my company took this student."
Files: `app/hte/page.tsx`, `confirmAcceptance` in `app/hte/actions.ts`
Walked at: fac3acf, 2026-12-14
States: confirmed — Gian | not confirmed — made by the test (Gian's date cleared, then put back)
Task path: My Trainees → Confirm acceptance → confirm "Confirm that your company accepted this trainee? The school will be notified." → the cell shows Confirmed [Test].
Handoff: should reach the student, the adviser and the coordinator | code sends to: the student (link `/student`), the adviser (`/faculty/students/<id>`), the program staff, coordinators **and every admin** (`/coordinator/students/<id>`) [Code] | proven 2026-12-14: Ana confirmed → Gian saw "NorthPeak Software Solutions confirmed your acceptance" on See all updates; Ramon's notice opened Gian's adviser page; Maria's link was `/coordinator/students/<Gian>` [Seen `tour-shots/handoffs/supervisor/4-1…4-3`, Test "Supervisor 4"] | cleanup: acceptance date and updated_at put back, 0 notices left (database checked).
Findings: HD1 decided 2026-12-14, aike: "Coordinators only"; built: coordinators, admin only when a program has none (`programNoticeReceivers`); proven: the handoff test checks the admin gets nothing, 15 passed.
Locked: "Supervisor 4 confirm acceptance" passed 2026-12-14 [Test].
Not checked: Maria opening the link by hand (her link value was checked).
Verdict: Good (Claude's call on aike's delegation, 2026-12-14)
Locked again: "Supervisor 4" passed in the full handoff run, 2026-12-14 [Test].
Trust: 4 Locked

### 5. Trainee page (`/hte/trainees/[id]`)
Task: "I want to review this trainee's week."
Files: `app/hte/trainees/[id]/page.tsx`, `components/practicum/StaffLead.tsx`
First look (Gian, laptop): "Needs you now: Review 5 days of time record; Review the journal for the week of Dec 7, 2026" then Days to review, Weekly journals, Time record by week (folded per week with totals), Attendance (Days logged 40, Late 5, Absent 0, Waiting 5), Performance evaluation. The order follows the work; numbers agree with the home (5 days + 1 journal = 6) [Seen `tour-shots/hte/laptop/hte-trainees-….png`].
Machine check: 0 items [Test sweep].
Not checked: phone by eye (sweep only).
Verdict: Good (Claude's call on aike's delegation, 2026-12-14)
Trust: 2 Accepted (reads only)

### 6. Review a day
Task: "I want to approve the hours my trainee logged, or say what is wrong."
Files: `components/practicum/SupervisorReviewForm.tsx`, `reviewDayForm` / `reviewTimeRecord` in `app/hte/actions.ts`, `lib/schemas.ts`
Walked at: fac3acf, 2026-12-14
Task path: Days to review → attendance (Present/Late/Absent) → Approve, or reason → Reject → "Time record approved." [Test]
Handoff: approve → **no notice**, the day counts toward the hours [Code]; reject → the student with the reason [Code] | proven 2026-12-14: Ana approved a test day → 0 notices, the day saved approved and verified [Seen `6-1`, `6-2`, Test "Supervisor 6"]; reject → Gian proven in Student 9 [Test] | cleanup: the test day deleted, 0 left.
Developer look: a day's rejection reason is 300 in the form but 500 on the server (`supervisorReviewSchema`), against "Server limits match the form" (CLAUDE.md 16) (HF3). The journal's reason is 500 in both.
Findings: HF3.
Locked: "Supervisor 6 approve a day" passed 2026-12-14 [Test].
Not checked: the student's view of the approved day by eye (the screenshot shows the top of Time & Journal only).
Fix (HF3, 2026-12-14): a day's rejection reason is now limited to 300 on the server, as in the form (`supervisorDayReviewSchema` in `lib/schemas.ts`, used by `reviewDayForm`, and a `tooLongProblem` check in `reviewTimeRecord`); a journal's stays 500 in both. [Test] "HF3" (failed first, passes: 300 accepted, 301 refused; journal 500/501).
Verdict: Refine (Claude's call on aike's delegation, 2026-12-14)
Locked again: "Supervisor 6" passed in the full handoff run, 2026-12-14 [Test].
Trust: 4 Locked

### 7. Approve all days
Task: "I want to approve the whole week at once."
Files: `verifyTimeRecords` in `app/hte/actions.ts`
First look: "Approve all 5 days" with "Approved days can no longer be changed by the trainee." under the list [Seen].
Handoff: none (no notice) [Code].
Not checked: **not run**: the button approves every waiting day, and Gian's 5 real waiting days would have been changed. Covered by the 2026-10-28 save (features-by-role) only.
Verdict: Good (Claude's call on aike's delegation, 2026-12-14). Still not run on purpose (it would approve Gian's real waiting days).
Trust: 2 Accepted (no notice)

### 8. Attendance
Task: "I want to record that my trainee was late or absent."
Files: `recordAttendance` in `app/hte/actions.ts`
Task path: Attendance → date, Mark as Absent, note → Record → "… marked absent." [Test]. Future dates refused (H4, 2026-12-10).
Handoff: should reach the student | code sends to: the student, with the note, link `/student/reports` [Code] | proven 2026-12-14: Ana marked a free day absent → Gian got "Your supervisor marked … as absent" and saw the note on Time & Journal [Seen `8-1`, `8-2`, Test "Supervisor 8"] | cleanup: the 0-hour day deleted, 0 notices left.
Developer look: note 300 in the form and on the server [Code].
Locked: "Supervisor 8 attendance" passed 2026-12-14 [Test].
Not checked: "Late" on a logged day (it would change a real day of Gian's).
Verdict: Good (Claude's call on aike's delegation, 2026-12-14)
Locked again: "Supervisor 8" passed in the full handoff run, 2026-12-14 [Test].
Trust: 4 Locked

### 9. Weekly journal review
Task: "I want to approve this week's journal or send it back."
Files: `reviewJournalForm` / `verifyJournal` in `app/hte/actions.ts`
Handoff: should reach the student when rejected, the adviser when approved | code sends to: reject → the student (week named, reason); approve → the adviser [Code] | proven 2026-12-14: Ana rejected a test week with a reason → Gian told which week and saw the reason; Ramon got nothing [Seen `9-1`, `9-2`, Test "Supervisor 9"]; approve → Ramon proven in Student 10 [Test] | cleanup: the test week deleted, 0 notices left.
Locked: "Supervisor 9 reject a journal" passed 2026-12-14 [Test].
Not checked: "Undo my decision" by hand.
Verdict: Good (Claude's call on aike's delegation, 2026-12-14)
Locked again: "Supervisor 9" passed in the full handoff run, 2026-12-14 [Test].
Trust: 4 Locked

### 10. Performance evaluation
Task: "I want to rate how my trainee did."
Files: `components/practicum/RatingForm.tsx`, `submitPerformanceEvaluation` in `app/hte/actions.ts`
First look: seven criteria, 1–5, Comments, Submit evaluation; the help says "The adviser and coordinator see it right away." The to-do appears only near the end of the hours [Seen, Code].
Handoff: should reach the adviser and the coordinator | code sends to: the adviser and the program staff (coordinators **and every admin**), "Average x / 5" in the body, each with a link to the student [Code] | proven 2026-12-14: Ana rated every item 4 → Ramon got "Average 4.00 / 5", opened the link and saw the comment in Evaluations; Maria's student page showed it too [Seen `10-1`, `10-2`, Test "Supervisor 10"] | cleanup: the evaluation deleted, 0 notices left.
Developer look: comments 4000 in the form and on the server [Code].
Findings: HD1 decided 2026-12-14, aike: "Coordinators only"; built: coordinators, admin only when a program has none (`programNoticeReceivers`); proven: the handoff test checks the admin gets nothing, 15 passed.
Locked: "Supervisor 10 performance evaluation" passed 2026-12-14 [Test].
Not checked: Update evaluation (second send).
Verdict: Good (Claude's call on aike's delegation, 2026-12-14)
Locked again: "Supervisor 10" passed in the full handoff run, 2026-12-14 [Test].
Trust: 4 Locked

### 11. Announcements (`/hte/announcements`)
Task: "I want to tell my trainees about a company holiday."
Files: `app/hte/announcements/page.tsx`, `postTraineeAnnouncement` in `app/hte/actions.ts`
First look: To (All my trainees (1) or a name), Title, Details, Send. The help says "They see it on their dashboard", but students see announcements under the bell (HF2, same as the adviser's AF2) [Seen page text].
Handoff: should reach the chosen trainees | code sends to: all trainees this term, or the one chosen, link `/student` [Code] | proven 2026-12-14: Ana sent to Gian only → exactly one notice, Gian's; he saw it on See all updates [Seen `11-1`, `11-2`, Test "Supervisor 11"] | cleanup: the announcement and its notice deleted, 0 left.
Locked: "Supervisor 11 announcement to one trainee" passed 2026-12-14 [Test].
Fix (HF2, 2026-12-14): "They get it as a notification under the bell. They can't reply here." (`app/hte/announcements/page.tsx`). [Test] "AF2/HF2" (failed first, passes); [Seen] `hte-announcements-1280.png`, `-390.png`.
Verdict: Refine (Claude's call on aike's delegation, 2026-12-14)
Locked again: "Supervisor 11" passed in the full handoff run, 2026-12-14 [Test].
Trust: 4 Locked

### 12–14. Profile, FAQ, phone
First look: Profile as the adviser's (40 characters, form and server agree) [Code]; FAQ answers for supervisors; phone: bottom bar Trainees, Announce, Profile, FAQ, More, nothing cut [Seen `tour-shots/hte/phone/hte.png`, Test sweep 0 items].
Not checked: FAQ answers read word by word; the trainee page on a phone by eye.
Verdict: Good (Claude's call on aike's delegation, 2026-12-14)
Trust: 2 Accepted (no handoff)

## Findings for aike

Status 2026-12-14 (Claude's call on aike's delegation): built XF1 (every staff role), HF2, HF3; HD1 decided earlier (coordinators only). HF1 built after aike's "Do what you recommend" (2026-12-14).

| # | Kind | What the supervisor sees | Why it trips them | Proposal |
|---|---|---|---|---|
| XF1 | Fix (all staff) | Menu badge "1" beside My Trainees, while the page says "6 items are waiting" | two numbers on one screen for what looks like the same thing; the badge counts unread notices | show the badge quietly as for the student, or only on the bell |
| HF1 | Fix | Laptop home: "Gian / Student / (demo)", "278.0 / 480" wrap | the Notifications column takes a third of the width | same answer as the adviser's AD3 (notices to the bell) |
| HF2 | Fix | Announcements: "They see it on their dashboard" | students get it under the bell | "They get it as a notification under the bell." |
| HF3 | Fix | (developer) a day's rejection reason: form 300, server 500 | breaks "server limits match the form" | server 300 for a day, 500 for a journal |
| HD1 | Decide | Acceptance and performance evaluation also notify every admin | same question as Student D2/D4/D6 | follow the D1 rule |
