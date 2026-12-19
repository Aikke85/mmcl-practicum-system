# Practicum Adviser (`faculty`): walkthrough ledger

Method: [METHOD.md](METHOD.md). Settings: [PROJECT.md](PROJECT.md). Earlier walks, before this system: `docs/changes/2026-12-09-adviser-walkthrough.md` (A1–A3) and `docs/changes/2026-12-10-adviser-hand-walk.md` (A4–A7, all fixed).

Walked overnight 2026-12-14 by Claude while aike slept ("do every user and every function"). The function list was built from `docs/status/features-by-role.md` section 2 and the adviser's menu; **it was not shown to aike before walking** (aike asleep). No verdict is aike's yet, so every function is at level 1 (level 2 is the owner's verdict).

Demo account: Prof. Ramon Adviser (demo), `2099radviser@live.mcl.edu.ph`. Advisees this term: Bea and Elle (Endorsed, not placed) and Gian (Deployed at NorthPeak, supervisor Ana Reyes). Every sign-in was printed by the test or the sweep ("Signing in as the adviser demo account (…)").

Build walked: `fac3acf` plus the uncommitted walk changes in the folder (production build, `npm start`, localhost:3000), 2026-12-14.

## Ledger

| # | Function | Page | Level | Handoff | Open |
|---|---|---|---|---|---|
| 1 | Sign in | `/login` | 2 Accepted | none | — |
| 2 | My students (home) | `/faculty` | 2 Accepted | none (reads only) | — (AF1, AD3 built; XF1 built) |
| 3 | Notifications (bell and home card) | header, `/faculty` | 2 Accepted | receives only | — (AD3 built: bell pop-up, /faculty/updates) |
| 4 | Student page (read) | `/faculty/students/[id]` | 2 Accepted | none (reads only) | — (AF3 built) |
| 5 | Weekly journal review | `/faculty/students/[id]` | 4 Locked | proven 2026-12-14 | — |
| 6 | Company visits | `/faculty/students/[id]` | 4 Locked | proven 2026-12-14 (no notice; seen by coordinator) | — (AF4 built) |
| 7 | P / F / C evaluation | `/faculty/students/[id]` | 4 Locked | proven 2026-12-14 | — (AD1 decided: keep open; AD2 decided) |
| 8 | Visit Logs and map | `/faculty/visits` | 2 Accepted | none (reads only) | — |
| 9 | Announcements | `/faculty/announcements` | 4 Locked | proven 2026-12-14 | — (AF2 built) |
| 10 | Forms | `/faculty/forms` | 2 Accepted | none (downloads) | — |
| 11 | Profile (contact number) | `/profile` | 2 Accepted | none | — |
| 12 | FAQ | `/faq` | 2 Accepted | none | — (AF4 built) |
| 13 | Phone layout | all | 2 Accepted | none | — |

"1 Walked + handoff locked": steps 1–5 and 9 are done with evidence and the handoff test passes, so the function goes straight to 4 Locked once aike gives Good (level 2 is the owner's verdict and comes first).

## Machine check (whole role)

2026-12-14: `SWEEP=1 SWEEP_ROLES=adviser`, every adviser page (7) at 1366 and 390 px: **0 items** [Test sweep.spec.ts, `tour-shots/adviser/sweep.json`].

## Cards

### 1. Sign in (`/login`)
Task: "I want to get to my students."
Files: `app/login/`
Walked at: fac3acf, 2026-12-14
States: active account — Ramon | gaps: deactivated account (not tried)
First look: same page as the student's (aike: Good on Student 1). Ramon lands on My Students [Seen sweep, `tour-shots/adviser/laptop/faculty.png`].
Machine check: 0 items [Test sweep].
Handoff: none.
Not checked: wrong password message, deactivated account (covered for students in the Student walk).
Verdict: Good (aike, 2026-12-14).
Trust: 2 Accepted (no handoff, so this is its highest level)

### 2. My students (`/faculty`)
Task: "I want to see which of my students needs me."
Files: `app/faculty/page.tsx`, `lib/lists.ts`, `lib/journal-review.ts`
Walked at: fac3acf, 2026-12-14
States: placed with a week to review — Gian | not placed — Bea, Elle | gaps: no advisees; every advisee evaluated
First look: the four counts agree with the rows (3 advisees; 1 journal to review = Gian's "1"; 1/3 visited = Gian; 0/3 evaluated) and with the menu badge "1" [Seen laptop and phone, `tour-shots/adviser/*/faculty.png`]. On the laptop the table is squeezed by the Notifications card beside it: "Bea / Student / (demo)" breaks over three lines and the section over two ("BSIT- / 4A") (AF1). The student Home moved its notices into the bell on aike's verdict (Student 2, g); the adviser home still has them as a third column (AD3). Phone: cards per student, readable [Seen].
Machine check: 0 items [Test sweep].
Task path: My Students → Open (Gian) → his page opens at the top with "Needs you now: Review the journal for the week of Nov 30, 2026" [Seen].
Handoff: none (reads only).
Developer look: counts use `adviserCanReview` like the student page (fixed A2) [Code].
Findings: AF1, AD3.
Not checked: an adviser with no advisees ("No students are assigned to you this term.", code only).
Fix (AD3 + AF1, 2026-12-14): the Notifications column left the home page for the header bell, as on the student Home; My students takes the full width and the section cell is `whitespace-nowrap`. XF1: the menu no longer repeats the unread count beside My Students; the bell carries it. Files: `app/faculty/page.tsx`, `components/layout/PortalLayout.tsx`, `components/layout/RoleShell.tsx`.
Proof: [Test] `tests/walk-staff-verdicts.test.ts` "AD3/AF1", "AD3", "XF1" (failed first, pass 2026-12-14). [Seen] Ramon, local build of the working tree, 1280 and 390 px: `tour-shots/verdicts-2026-12-14/adviser-home-1280.png`, `adviser-home-390.png`; every name and section on one line at 1280 (each name line 20 px high, measured). Re-walk of steps 1–4 for this change: done (first look, page check by eye, task path Open → Gian).
Verdict: Refine (Claude's call on aike's delegation, 2026-12-14)
Trust: 2 Accepted (no handoff)

### 3. Notifications
Task: "I want to know when something waits for me."
Files: `components/practicum/Notifications.tsx`, `components/layout/NotificationBell.tsx`
Walked at: fac3acf, 2026-12-14
First look: the home card lists "Gian Student (demo)'s weekly journal is ready for your review", week in the second line, newest first [Seen laptop, phone]. One notice reads "Form: OVPAA-030A · Practicum Intent Form" (the old code, already waiting for aike in the handoff, item 5).
Handoff: receives only (from the supervisor's approval: proven in Student 10).
Not checked: Mark all read on this build (fixed and tested 2026-12-09, A1).
Fix (AD3, 2026-12-14): the adviser's bell opens the same pop-up as the student's (unread notices, Mark all read, See all updates); See all updates opens the new `/faculty/updates` (every notice, newest first). Files: `components/layout/PortalLayout.tsx`, `app/faculty/updates/page.tsx`, `components/practicum/StudentHome.tsx` (`SchoolUpdates` takes the page to return to).
Proof: [Test] "AD3: the adviser's bell opens the pop-up…" (failed first, passes). [Seen] `adviser-bell-open-1280.png` ("1 unread", the journal notice, See all updates), `adviser-updates-390.png`.
Verdict: Refine (Claude's call on aike's delegation, 2026-12-14)
Trust: 2 Accepted (receives only)

### 4. Student page (`/faculty/students/[id]`)
Task: "I want to see how this student is doing."
Files: `app/faculty/students/[id]/page.tsx`, `components/practicum/StaffLead.tsx`, `components/practicum/Evaluations.tsx`
Walked at: fac3acf, 2026-12-14
States: deployed with weeks waiting — Gian | not placed — Bea, Elle (warning "isn't placed with a company yet") [Code] | gaps: a week rejected by the supervisor
First look (Gian, laptop): the header ("278 / 480 hours", "39.5 h waiting", company, adviser, supervisor, training dates) agrees with My Students (278.0, 58%) [Seen `tour-shots/adviser/laptop/faculty-students-….png`]. The page is 5,800 px tall: the Time record lists all 40 days one per row, between the P/F/C form and the evaluations the P/F/C is "based on", so the adviser decides before seeing the evidence (AF3).
Machine check: 0 items [Test sweep].
Handoff: none (reads only); the actions on it are functions 5–7.
Not checked: phone first look by eye (sweep only: no sideways scroll, nothing cut); Bea's page by eye.
Fix (AF3, 2026-12-14): the Time record shows the last 7 days and "Show all 40 days" (a `<details>`, no new dependency); Evaluations now sit above "Your evaluation (P / F / C)". File: `app/faculty/students/[id]/page.tsx`.
Proof: [Test] "AF3" (failed first, passes). [Seen] section order read from the page: Weekly journals | Company visits | Evaluations | Your evaluation (P / F / C) | Time record | Contact | Progress; 7 rows, 40 after Show all; `adviser-time-390.png`, `adviser-evaluations-1280.png`.
Verdict: Refine (Claude's call on aike's delegation, 2026-12-14)
Trust: 2 Accepted (no handoff)

### 5. Weekly journal review (`/faculty/students/[id]`, Weekly journals)
Task: "I want to acknowledge this week or send it back with what to fix."
Files: `app/faculty/students/[id]/page.tsx`, `reviewJournal` in `app/faculty/actions.ts`, `lib/journal-review.ts`
Walked at: fac3acf, 2026-12-14
States: waiting for the supervisor (Return only) — Gian Dec 7 | needs your review (Acknowledge + Return) — Gian Nov 30 | acknowledged — Gian older weeks | returned — made by the test [Seen laptop] | gaps: rejected by the supervisor
First look: each week shows one status; the waiting week offers Return but not Acknowledge, as the help line says ("The company supervisor approves each week first") [Seen].
Task path: Open Gian → week "Needs your review" → type a remark → Return → "Journal returned to the student." [Test]. Return without a remark is refused (tested 2026-12-09).
Handoff: should reach the student | code sends to: the student, title names the week, link `/student/reports` [Code reviewJournal] | proven 2026-12-14: Ramon returned a supervisor-approved week with "[walk-test] Add what you learned on Tuesday." → Gian got "Your journal for the week of … was returned" (link `/student/reports`) and saw the remark on Time & Journal [Seen `tour-shots/handoffs/adviser/5-1…5-2`, Test handoffs/adviser.spec.ts "Adviser 5"]. Acknowledge → student proven in Student 10 [Test]. | cleanup: the test week deleted, 0 notices left (database checked).
Developer look: remark limit 1000 in the form and on the server [Code]. A forged Acknowledge before the supervisor approves is refused (2026-12-09).
Findings: none new.
Locked: "Adviser 5 journal return" passed 2026-12-14 [Test].
Not checked: a week the supervisor rejected (no demo data in that state).
Verdict: Good (Claude's call on aike's delegation, 2026-12-14)
Locked again: "Adviser 5 journal return" passed in the full handoff run, 2026-12-14 [Test].
Trust: 4 Locked

### 6. Company visits (`/faculty/students/[id]`, Company visits)
Task: "I want to record that I visited the student's company."
Files: `logVisit` in `app/faculty/actions.ts`, `components/practicum/Evaluations.tsx` (`VisitList`), `app/coordinator/students/[id]/page.tsx`
Walked at: fac3acf, 2026-12-14
States: visited once — Gian | not placed — Bea, Elle (form still shown, with the warning) | gaps: a visit with a proof file (tested 2026-12-10)
First look: Log a visit (date, how, observations, feedback, strengths, "Send next year's students here?", proof) beside "Visits so far (1)" [Seen laptop].
Task path: Open Gian → Visit date today, How Online, observations → Save visit → "Visit logged." [Test].
Handoff: should reach the coordinator (monitoring, reports) | code sends: **no notice**; the visit appears on the coordinator's student page ("Adviser visits") and in Reports [Code] | proven 2026-12-14: Ramon saved a visit → 0 notices → Maria opened Gian's page and saw the observation text [Seen `6-1`, `6-2`, Test "Adviser 6"] | cleanup: the visit deleted, 0 notices left (database checked).
Developer look: observations 10–4000, feedback and strengths 4000, form and server agree; future date refused (A6) [Code].
Findings: AF4 (the FAQ says "Log a company visit"; the form is "Log a visit").
Locked: "Adviser 6 company visit" passed 2026-12-14 [Test].
Not checked: proof upload this time (tested 2026-12-10); Reports' Adviser visits table.
Fix (AF4, 2026-12-14): the FAQ now says "use Log a visit under Company visits" (`app/faq/page.tsx`). [Test] "AF4" (failed first, passes); [Seen] FAQ page text on the local build.
Verdict: Refine (Claude's call on aike's delegation, 2026-12-14)
Locked again: "Adviser 6 company visit" passed in the full handoff run, 2026-12-14 [Test].
Trust: 4 Locked

### 7. P / F / C evaluation (`/faculty/students/[id]`, Your evaluation)
Task: "I want to give my Pass / Fail / Continuing for this student."
Files: `submitAdviserEvaluation` in `app/faculty/actions.ts`, `app/coordinator/students/[id]/page.tsx`
Walked at: fac3acf, 2026-12-14
States: not given — all three | given (button "Update") — made by the test | gaps: none
First look: the form is open for Gian while he is Deployed with 278 of 480 hours and the supervisor's evaluation "Not submitted yet", although its help says "Based on the company supervisor's evaluation and the student's requirements" (AD1) [Seen laptop].
Task path: Result C, notes → Submit → confirm "Send this evaluation of Gian Student (demo) to the coordinator?" → "Evaluation submitted to the coordinator." [Test].
Handoff: should reach the coordinator | code sends to: the program staff (coordinators **and every admin**), link `/coordinator/students/<placement>` [Code] | proven 2026-12-14: Ramon sent C → Maria got "Adviser evaluation for Gian Student (demo): C" with the link; the admin got it too; Maria opened the link and saw the notes on Gian's page [Seen `7-1`, `7-2`, Test "Adviser 7"] | cleanup: Gian's adviser_eval, notes, date and updated_at put back (null), 0 notices left (database checked).
Developer look: notes 2000 in the form and on the server; forged "A" refused (2026-12-10) [Code].
Findings: AD1; AD2 decided 2026-12-14, aike: "Coordinators only"; built: coordinators, admin only when a program has none (`programNoticeReceivers`); proven: the handoff test checks the admin gets nothing, 15 passed.
Locked: "Adviser 7 P/F/C evaluation" passed 2026-12-14 [Test].
Not checked: the coordinator's "Encode the final grade" to-do that a P/F/C opens (grade is locked for Gian: 5 of 8 documents).
AD1 decided (Claude's call on aike's delegation, 2026-12-14): P/F/C stays open while the student is Deployed. There is no institutional rule on when it opens (CLAUDE.md 6), so nothing is hard-coded; the adviser judges. No code change.
Verdict: Good (Claude's call on aike's delegation, 2026-12-14)
Locked again: "Adviser 7 P/F/C evaluation" passed in the full handoff run, 2026-12-14 [Test].
Trust: 4 Locked

### 8. Visit Logs and map (`/faculty/visits`)
Task: "I want to see which companies I still have to visit."
Files: `app/faculty/visits/page.tsx`, `components/practicum/PracticumMap.tsx`, `lib/map.ts`
Walked at: fac3acf, 2026-12-14
First look: "My visits" map with NorthPeak marked Visited, "1 student · Visited" under it, and "All my visit logs" (Nov 18, 2026, Gian, On-site, Endorse for next batch) [Seen laptop]. Bea and Elle have no company, so they are not in "Not yet visited" (correct).
Machine check: 0 items [Test sweep].
Handoff: none (reads only).
Not checked: the Plain map tab by eye (e2e `map.spec.ts` covers it).
Verdict: Good (Claude's call on aike's delegation, 2026-12-14)
Trust: 2 Accepted (reads only)

### 9. Announcements (`/faculty/announcements`)
Task: "I want to tell all my students something at once."
Files: `app/faculty/announcements/page.tsx`, `postAdviseeAnnouncement` in `app/faculty/actions.ts`, `lib/audit.ts` (`announce`), `components/layout/NotificationBell.tsx`, `app/student/updates/page.tsx`
Walked at: fac3acf, 2026-12-14
First look: Title, Details, Send; "Sent announcements: No announcements yet." The help says "They see it on their dashboard and get a notification", but the student Home no longer shows announcements (moved to the bell on aike's Home verdict, 2026-12-13) (AF2) [Seen laptop; Test: the first run looked for it on Gian's Home and failed].
Task path: Title, Details → Send → confirm "…It can't be recalled." → "Sent to 3 advisees." and it is listed under Sent announcements [Test].
Handoff: should reach the adviser's advisees | code sends to: every advisee this term, link `/student` [Code] | proven 2026-12-14: Ramon sent "[walk-test] Company visit schedule" → exactly 3 notices, all to students; Gian saw it in the bell ("From Prof. Ramon Adviser (demo)") and on See all updates [Seen `9-1`, `9-2-student-bell`, Test "Adviser 9"] | cleanup: the announcement row and its notices deleted, 0 left (database checked).
Developer look: title 150 and details 2000 in the form and on the server [Code].
Findings: AF2.
Locked: "Adviser 9 announcement" passed 2026-12-14 [Test].
Not checked: Bea's and Elle's bells by eye (their notices were counted in the database).
Fix (AF2, 2026-12-14): the line reads "They get it as a notification under the bell." (`app/faculty/announcements/page.tsx`; the supervisor's page too, HF2). [Test] "AF2/HF2" (failed first, passes); [Seen] `adviser-announcements-1280.png`, `-390.png`.
Verdict: Refine (Claude's call on aike's delegation, 2026-12-14)
Locked again: "Adviser 9 announcement" passed in the full handoff run, 2026-12-14 [Test].
Trust: 4 Locked

### 10. Forms (`/faculty/forms`)
Task: "I want the blank forms I and my students need."
Files: `app/faculty/forms/page.tsx`, `app/api/adviser-forms/`, `app/api/templates/`
Walked at: fac3acf, 2026-12-14
First look: "Your forms: The administrator hasn't uploaded any adviser forms yet." and the students' four forms (030A, 030B, 030C, 030D) with Download [Seen page text]. 030A is the old code (handoff item 5, waiting for aike).
Machine check: 0 items [Test sweep].
Handoff: none.
Not checked: a download this time (a real PDF downloaded 2026-12-10).
Verdict: Good (Claude's call on aike's delegation, 2026-12-14)
Trust: 2 Accepted (no handoff)

### 11. Profile (`/profile`)
Task: "I want my contact number to be right."
Files: `app/profile/`, `lib/profile.ts`
First look: account (set by the school) and the contact number, "Stored encrypted. Leave it empty to remove it." [Seen page text].
Developer look: 40 characters in the form and on the server [Code].
Handoff: none.
Not checked: saving (e2e `profile.spec.ts` 7/7, 2026-11-30).
Verdict: Good (Claude's call on aike's delegation, 2026-12-14)
Trust: 2 Accepted (no handoff)

### 12. FAQ (`/faq`)
First look: two adviser questions. "Open a student from My Students and use Log a company visit" names a button that reads "Log a visit" (AF4) [Code app/faq/page.tsx, Seen page text].
Fix (AF4, 2026-12-14): see card 6. [Test] "AF4".
Verdict: Refine (Claude's call on aike's delegation, 2026-12-14)
Trust: 2 Accepted (no handoff)

### 13. Phone layout
First look: My Students as cards; the More menu holds Visit Logs, Announcements, Forms, Profile, FAQ, Log out, nothing cut [Seen `tour-shots/adviser/phone/faculty.png`, `more-menu.png`]. Sweep: no sideways scroll on any page [Test].
Not checked: the student page and visits map on a phone by eye (sweep only).
Verdict: Good (Claude's call on aike's delegation, 2026-12-14)
Trust: 2 Accepted (no handoff)

## Findings for aike

Status 2026-12-14 (Claude's call on aike's delegation): built AF1, AF2, AF3, AF4 and AD3 (notices under the bell, new page `/faculty/updates`); decided AD1 keep P/F/C open (no code); AD2 decided earlier (coordinators only). Proof on each card.

| # | Kind | What the adviser sees | Why it trips them | Proposal |
|---|---|---|---|---|
| AF1 | Fix | Laptop, My students: "Bea / Student / (demo)" on three lines, "BSIT- / 4A" on two | names and codes broken mid-word are hard to scan | keep the section on one line (`whitespace-nowrap`); see AD3 for the space |
| AF2 | Fix | Announcements: "They see it on their dashboard and get a notification." | students no longer see announcements on Home; they are under the bell | "They get it as a notification under the bell." (same check on the supervisor's page) |
| AF3 | Fix | Student page: 40 time-record rows between the P/F/C form and the evaluations; page 5,800 px | the evidence for P/F/C is far below the form | show the last 7 days with "Show all 40 days"; put Evaluations above "Your evaluation" |
| AF4 | Fix | FAQ: "use Log a company visit" | the form says "Log a visit" | "use Log a visit under Company visits" |
| AD1 | Decide | P/F/C can be sent while the student is Deployed and before the supervisor's evaluation | the help says it is based on that evaluation | keep it open (the adviser judges), or open it only once the supervisor's evaluation is in (a school rule: setting, not hard-coded) |
| AD2 | Decide | "Adviser evaluation for …: C" also goes to every admin | same question as Student D2/D4/D6 | follow the D1 rule: coordinators, admin only when a program has none |
| AD3 | Decide | Notifications are a third column on the adviser home | the student's moved to the bell on aike's verdict | move them to the bell for the adviser too, giving My students the full width |
