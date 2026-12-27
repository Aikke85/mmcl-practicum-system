# Features by role

Checked 2026-11-21 on the PC's working tree (`uat/day2` @ `5facaa7` + uncommitted changes); rows dated 2026-11-17 or later are not on `feature/coordinator` yet. Marks are explained in [README.md](README.md).

## How each mark was decided

- **Code:** every page under `app/` reads from Supabase (`lib/db.ts`, server side, secret key). Every form posts to a server action that writes to Supabase. No page uses mock data.
- **Live proof:** each server action writes an `audit_log` row only *after* its save succeeds. So an audit row in the live `practicum-dev` database proves that action saved real data at least once. The "Last saved" column is the newest such row (queried 2026-11-16).
- **Retest note:** the code was reworked on 2026-11-06 (fix pass) and 2026-11-10 (roles and checklist). A feature last saved **before 2026-11-06** worked then, but has not been saved through the current code. Those are marked ✅ with "retest" in the notes.
- **Page loads:** all 50 menu pages for all 6 roles loaded without errors on a production build on 2026-11-10 (`docs/changes/2026-11-10-system-improvements.md`, section 7).

Demo accounts (password in `.env.local`, `DEMO_PASSWORD`) are listed in [system-facts.md](system-facts.md).

**Update 2026-11-17 (system review):** the whole system was re-tested end to end on a production build of `uat/day2` (lifecycle 44 of 44, access and tamper tests all refused, 0 WCAG 2.2 AA violations on 126 page views). Bugs B1–B11 are fixed and the adviser, company supervisor and coordinator detail pages were redesigned; nothing is committed. See [system-review/findings.md](system-review/findings.md) and [docs/changes/2026-11-16-system-review.md](../changes/2026-11-16-system-review.md). Rows changed by it say "system review".

**Update 2026-11-17:** every feature below was retested in the UI on 2026-11-16 (63 of 63 pass, [retest-2026-11-16.md](retest-2026-11-16.md)). The Day 2 fixes and decisions C1, C2 and the lunch break are on the local branch `uat/day2`, not yet committed or merged ([docs/changes/2026-11-17-uat-day2-fixes.md](../changes/2026-11-17-uat-day2-fixes.md)). Rows changed by them say so.

---

## 1. Student Intern (`student`) · pages in `app/student/`, actions in `app/student/actions.ts`

| Feature | Page | Status | Last saved | Notes |
|---|---|---|---|---|
| Sign in | `/login` | ✅ | 2026-11-16 (256 logins logged) | Supabase Auth. No self sign-up, no password reset by email. |
| Dashboard: progress tracker, hours, announcements, notifications | `/student` | ✅ reads only | | Progressive phase display and phase lock (migration 004). |
| Profile (contact, guardian; encrypted) | `/student/profile` | ✅ | 2026-11-16 | `saveProfile`. Mobile, address, guardian are encrypted. Since the UX pass (2026-11-16, `uat/day2`, not committed): section is read-only for students (set by the school). |
| Profile for staff and supervisors (account, own contact number; encrypted) | `/profile` | ✅ | 2026-11-30 (`profile.spec.ts` 7/7) | `saveContactNumber`. Adviser, coordinator, admin, OSPGE, supervisor. Number in `users.phone_enc`, visible only to its owner. |
| Skill assessment | `/student/assessment` | ⚠️ Partly | 2026-11-12 | `submitAssessment` saves (encrypted). **The questions are placeholders** (`lib/constants.ts` line 60): the real instrument is not approved yet. |
| Company list with recommendations | `/student/companies` | ⚠️ Partly | reads only | Rule-based match in `lib/alignment.ts` (student level vs. company minimum per skill cluster). Only companies with an active MOA. Depends on placeholder questions and on companies having requirements (4 of 6 live companies do). |
| Company map: active-MOA companies, details on tap | `/student/companies` | ✅ | 2026-11-27 | `PracticumMap` (plain view); e2e `map.spec.ts`. |
| Search companies, postings and map in one box, incl. by city or address (PRE-10) | `/student/companies` | ✅ | 2026-12-07 (reads only) | `lib/company-search.ts`; unit `company-search.test.ts`; e2e `role-gaps.spec.ts` 4/4, 2026-12-07. |
| Request endorsement (incl. proposing a new company) | `/student/endorsements` | ✅ | 2026-12-07 | `requestEndorsement`; e2e `proposal-proofs.spec.ts` 1/1 (proposed company, no duplicate). |
| Withdraw an endorsement request | `/student/endorsements` | ✅ | 2026-12-09 | `withdrawEndorsement`. Student walkthrough (`docs/changes/2026-12-08-student-walkthrough.md`): cancel keeps it, confirm withdraws it; two in a row work after finding 3 was fixed. |
| Report company's answer (accepted / not accepted) | `/student/endorsements` | ✅ | 2026-12-08 | `reportEndorsementOutcome`, saves the date (`answered_at`). "Not accepted" saved in `tests/e2e/pre-practicum.spec.ts`; "accepted" saved in the student walkthrough (`docs/changes/2026-12-08-student-walkthrough.md`): sets the placement's company, notifies staff, hides the request form. |
| Upload requirements (encrypted, versioned) | `/student/requirements` | ✅ retest | 2026-10-05 | `uploadSubmission`. PDF, image or Word, 4 MB max. |
| Download blank forms from own Requirements page | `/student/requirements` | ✅ | 2026-11-17 | Built Day 3 on `uat/day2` (not merged): "Download blank form" on each item with a form, via the existing `/api/templates/<id>`. Tested as the student (`stage_template.download`). Coordinators can still send forms too. |
| Daily time record (DTR) | `/student/reports` | ✅ | 2026-11-17 | `addTimeRecord`. Hours from time in and out always take off the mandatory 1-hour lunch break, on every day (`dtrHours` in `lib/time.ts`, unit tested; decision C7, aike 2026-11-16). A day of 1 hour or less is refused. Existing rows recalculated (1 changed: Gian 2026-08-31, 8.5 → 7.5 h). Branch `uat/day2` (also on the JARVIS branch), not on `feature/coordinator`. |
| Weekly journal | `/student/reports` | ✅ | 2026-10-28 | `submitJournal`. |
| Host (company) evaluation, shown as "Rate your company" | `/student/evaluation` | ✅ | 2026-11-16 | `submitHostEvaluation`. Since the UX pass: opens once the student is Deployed or later (checked on the server too). 2026-12-13: follows OVPAA-030K (22 statements, 5–1 plus NA, a comment per part), with an answered count and a printable copy of the student's answers at `/forms/030k/[id]` (`79d704f`). |
| Student pages redesigned (UX pass) | all `/student/*` | 🟡 not committed | 2026-11-16 | Plain lists, one status per row, no staff jargon, stage-grouped menu, "Time & Journal", requirements and journals with "Fix" flows. See `docs/changes/2026-11-16-student-ux-pass.md`. Live on the local dev server only. |
| Messages | `/messages` | ⏸ Off | | Turned off on purpose (`MESSAGING_ENABLED = false`). Announcements only. |
| FAQ | `/faq` | ✅ reads only | | Static content. |

## 2. Practicum Adviser (`faculty`) · `app/faculty/`

| Feature | Page | Status | Last saved | Notes |
|---|---|---|---|---|
| My students list | `/faculty` | ✅ reads only | | Only students assigned to this adviser (`lib/access.ts`). Section column (DUR-21, e2e `role-gaps.spec.ts` 4/4, 2026-12-07). |
| Student detail: requirements, hours, journals, evaluations | `/faculty/students/[id]` | ✅ reads only | | |
| Review weekly journal (acknowledge / return) | `/faculty/students/[id]` | ✅ | 2026-12-07 | `reviewJournal`; return with a required remark proven by e2e `review-proofs.spec.ts`. |
| Log a visit with proof file | `/faculty/students/[id]`, `/faculty/visits` | ✅ | 2026-11-16 | `logVisit`. Proof is encrypted. Opens in the browser with its real type since `uat/day2` (was a download). |
| Company map: advisees' companies marked visited / partly / not yet; plain map toggle | `/faculty/visits` | ✅ | 2026-12-07 | `PracticumMap`; e2e `map.spec.ts` (adviser plain map toggle 2026-12-07). |
| Adviser evaluation (Pass / Fail / Conditional) | `/faculty/students/[id]` | ✅ retest | 2026-10-05 | `submitAdviserEvaluation`. |
| Announcements to advisees | `/faculty/announcements` | ✅ | 2026-10-28 | `postAdviseeAnnouncement`. |
| Download a blank form sent by the coordinator | link in announcement | ✅ | 2026-11-10 | `/api/templates/[id]`. |
| Forms page: own adviser forms and the students' forms, kept apart (DUR-20) | `/faculty/forms` | ✅ | 2026-12-07 | `/api/adviser-forms/[id]` (students and supervisors 403); e2e `role-gaps.spec.ts` 4/4, 2026-12-07. |

## 3. Practicum Coordinator (`coordinator`) · `app/coordinator/`

| Feature | Page | Status | Last saved | Notes |
|---|---|---|---|---|
| Dashboard | `/coordinator` | ✅ reads only | | 2026-11-24: the 4 count cards are links (Students, Students with a company, Requirements queue, Students completed) and each list shows the same number; status names link to the filtered list; "Placed per company" in the Status card. "Documents to review" now counts only pending documents with a file, like the queue. See docs/changes/2026-11-24-coordinator-dashboard-links.md. |
| Students list and filter (monitoring sheet) | `/coordinator/students` | ✅ reads only | 2026-11-20 (CSV) | Click-into-student bug fixed 2026-11-10. 2026-11-20: one row per student with company and supervisor, dates, adviser and last visit, hours, documents approved/missing (same rule as the grade lock), grade; program filter for admins only; 2026-11-24: company filter (with / without a company); "Download as Excel (CSV)" via `/api/export/students` (audit `students.download`). See docs/changes/2026-11-20-coordinator-students-monitoring.md. |
| Class grade sheet | `/coordinator/grades` | ✅ | 2026-11-20 | All own-program students on one page: adviser P/F/C, supervisor evaluation, documents, presentation, final grade. `saveGradeSheet` saves changed grades only, same rules as `encodeGrade` (`lib/grade-rules.ts`: C2 lock, 20-character cap, coordinator only); per-row Saved / refused. "Download grade sheet (CSV)" via `/api/export/grades` (audit `grades.download`). Project layout, not the official template. See docs/changes/2026-11-20-coordinator-grade-sheet.md. |
| Sections (DUR-2) | `/coordinator/sections`, `/coordinator/students`, `/coordinator/grades` | ✅ | 2026-11-27 | Sections per program per term (`section` table, `placement.section_id`): add, rename, delete when empty; tick students and "Move selected" (`assignSection`), Section picker on the student page; section filter on Students, Grade sheet and both CSVs; SIP report uses the term's section; account form and import pick an existing section. Unit tests `tests/sections.test.ts`; browser test `tests/e2e/sections.spec.ts` 6/6 passed 2026-11-27 on a production build. See docs/changes/2026-11-27-sections.md. |
| Student detail: status, company, dates | `/coordinator/students/[id]` | ✅ retest | 2026-10-05 | `updatePlacement`. Status is set by hand; nothing moves a student automatically (decision A3 pending). |
| Tick pre-deployment steps | `/coordinator/students/[id]` | ✅ | 2026-11-17 | `toggleStep`. System review (B1): only plain steps can be ticked; document steps are done when the upload is approved, and a forged tick on one is refused (`lib/steps.ts`, unit tested). |
| Optional scan on a ticked step (PRE-3) | `/coordinator/students/[id]` | ✅ | 2026-11-30 | `attachStepScan`, `removeStepScan`: encrypted like every upload; unticking removes it. Adviser and student see "View scan". `tests/e2e/pre-practicum.spec.ts`. See docs/changes/2026-11-30-pre-practicum-gaps.md. |
| Qualified mark (PRE-1) | `/coordinator/students/[id]`, `/coordinator/students` | ✅ | 2026-11-30 | `setQualified` (and the bulk `markSelectedQualified` / `undoSelectedQualified`): a mark and a filter only, blocks nothing. Qualified filter and CSV column. `tests/e2e/pre-practicum.spec.ts`. |
| Not-accepted list (PRE-8) | `/coordinator/endorsements` | ✅ | 2026-11-30 | "Not accepted by the company": student, company, reported date, what happened since (`lib/pre-practicum.ts`, unit tested). `tests/e2e/pre-practicum.spec.ts`. |
| Presentation score and final grade | `/coordinator/students/[id]` | ⚠️ Partly | 2026-11-17 | `encodeGrade`. Only the program's coordinator can encode the grade. **Locked until every required document is approved** (decision C2, 2026-11-16; branch `uat/day2`): the page lists what is missing; clearing a grade is always allowed. Grading scale unconfirmed (matrix E-2). |
| Endorsements: issue letter / decline | `/coordinator/endorsements` | ✅ | 2026-11-03 | `decideEndorsement`. Reference number from `next_endorsement_reference()`. |
| Printable endorsement letter | `/endorsement/[id]` | ✅ reads only | | Real institutional letter template not provided yet. |
| Review requirement documents (approve / return with remarks) | `/coordinator/requirements` | ✅ retest | 2026-10-05 | `reviewSubmission`. |
| Assign advisers (with company map) | `/coordinator/faculty` | ✅ | 2026-11-03 | `assignAdviser`. |
| Company map: students per company, adviser colors, assign from a pin, plain map | `/coordinator/faculty` | ✅ | 2026-11-27 | `PracticumMap`, `lib/map.ts`; e2e `map.spec.ts`. 2026-12-08: companies too close to tell apart share a group badge that zooms in on tap (`groupClosePins`; e2e "close companies share a group badge"); checked on the defense demo data. |
| Announcements (broadcast) | `/coordinator/notifications` | ✅ | 2026-11-17 | `broadcast`. In-app only, no email or SMS. System review (B2): a coordinator reaches their own program only ("Everyone in my program", "Company supervisors of my interns"); admin stays school-wide. |
| SIP report (view, CSV, print) | `/coordinator/export`, `/api/export/sip` | ✅ | 2026-12-07 | Prints on landscape A4 with every column (fixed 2026-12-07: the table was 250 px too wide); e2e `coordinator-proofs.spec.ts` "POST-7". See docs/changes/2026-12-07-coordinator-proofs.md. |
| Reports: Feedback on HTE, Practicum summary, Adviser visits, Honoraria (table, CSV, print) | `/coordinator/reports`, `/api/export/report` | ✅ | 2026-11-30 | `lib/reports.ts`. Not the school's official templates. Prints on landscape A4 with every column (fixed 2026-11-30, `db1c517`: portrait cut off the last three); e2e `a11y.spec.ts` "report table fits the printed page". Feedback on HTE (with the MOA filter) and honoraria open, download as CSV and print: e2e `coordinator-proofs.spec.ts` 2026-12-07. |
| Company ratings for the MOA review (OSPGE, admin): one printed page per company, per-item averages, comments, each adviser's latest "endorse next batch" mark (POST-8, POST-10) | `/coordinator/companies/ratings` | ✅ | 2026-11-30 | `lib/company-ratings.ts`. `company-feedback.spec.ts` 12/12 on a production build; read-only page. |
| Accounts: create one | `/coordinator/accounts` | ✅ | 2026-12-07 | `createAccount`. Form changes with the role picked (2026-11-10). e2e `staff-accounts.spec.ts`: the admin creates coordinator, OSPGE and admin accounts, the coordinator an adviser; each signs in (2026-12-07). |
| Accounts: import students (CSV) | `/coordinator/accounts` | ✅ | 2026-11-30 | `importStudents`. e2e `accounts.spec.ts`: section by name, unknown section refused per line, repeats skipped. |
| Accounts: deactivate / reactivate | `/coordinator/accounts` | ✅ | 2026-11-17 | `setAccountActive`. Both retested 2026-11-16. Since `uat/day2`, deactivated students drop out of every term list, count, adviser load and picker (`queryPlacements`); Accounts still lists them. |
| Accounts: reset a password by hand | `/coordinator/accounts` | ✅ | 2026-11-30 | `resetPassword`. Staff sets a temporary password; e2e `accounts.spec.ts` (new one signs in, old one refused). |
| Checklist and documents (read-only), download and send blank forms | `/coordinator/checklist` | ✅ | 2026-11-10 | `sendStageTemplate`. Four blank forms are uploaded, each for every program: the Practicum Intent Form (OVPAA-016-01 Rev 02), 030B, 030C and 030D (`npm run upload-forms`, 2026-12-13; counted in the database 2026-12-14, CF2). Items without a form keep Send/Download greyed out. |
| Adviser forms on the Checklist page: download, send to own program's advisers (DUR-20) | `/coordinator/checklist` | 🟡 | never | `sendAdviserForm`. Page checked by `a11y.spec.ts` 2026-12-07; Send has no browser test. |
| Audit log | `/coordinator/audit` | ✅ reads only | | System review (B11): coordinators see actions by people in their program only; 50 per page; sign-ins hidden unless asked for. |
| Companies, postings, MOA (editing) | | removed | | Moved to OSPGE on 2026-11-10 (owner decision). |
| Partner companies, read-only (MOA status, signed, expires) | `/coordinator/partners` | ✅ reads only | 2026-11-21 (reads only) | Added 2026-11-21 (aike approved the read-only exception). Filters Active MOA (default), pending, expired, no MOA, all. No forms; OSPGE keeps editing. Counts matched the live DB (3/3/1/1, 8) signed in as the coordinator; e2e `partners.spec.ts` 8/8, full suite 138/138 on the production build. See docs/changes/2026-11-21-coordinator-partner-companies.md. |

## 4. Company Supervisor (`hte`) · `app/hte/`

| Feature | Page | Status | Last saved | Notes |
|---|---|---|---|---|
| My trainees | `/hte` | ✅ reads only | | Only trainees assigned to this supervisor. |
| Confirm a trainee's acceptance | `/hte` | ✅ | 2026-11-30 | `confirmAcceptance`. e2e `acceptance.spec.ts` (and `lifecycle.spec.ts`). |
| Approve / reject a DTR day | `/hte/trainees/[id]` | ✅ | 2026-11-17 | `reviewTimeRecord`. A **reason is required to reject** (decision C1, 2026-11-16; branch `uat/day2`), checked in the browser and on the server. The student sees it on Weekly Reports. |
| Verify time records in bulk | `/hte/trainees/[id]` | ✅ | 2026-10-28 | `verifyTimeRecords`. |
| Record attendance (present / late / absent) | `/hte/trainees/[id]` | ✅ | 2026-12-07 | `recordAttendance`; e2e `review-proofs.spec.ts` (absent with and without a logged day, late, future refused). |
| Approve / reject a weekly journal | `/hte/trainees/[id]` | ✅ | 2026-12-07 | `verifyJournal`. A reason is required to reject (decision C1); reject proven by e2e `review-proofs.spec.ts`. |
| Announcements to all trainees or to one (DUR-22) | `/hte/announcements` | ✅ | 2026-12-07 | `postTraineeAnnouncement`; e2e `role-gaps.spec.ts` 4/4, 2026-12-07. |
| Performance evaluation | `/hte/trainees/[id]` | ✅ retest | 2026-10-05 | `submitPerformanceEvaluation`. Criteria come from Settings. |

## 5. Administrator (`admin`) · uses `app/coordinator/` pages

Has everything the coordinator has, for every program, plus:

| Feature | Page | Status | Last saved | Notes |
|---|---|---|---|---|
| Settings: programs (incl. phase lock) | `/coordinator/settings` | ✅ | 2026-12-07 | `saveProgram`. e2e `settings.spec.ts` (DUR-25): new program with required hours, offered on Accounts. |
| Settings: departments | `/coordinator/settings` | ✅ | 2026-11-17 | `saveDepartment`. Saved by the 2026-11-16 retests. System review: existing departments can now be edited in place (were add-only). e2e `settings.spec.ts` (DUR-25), 2026-12-07. |
| Settings: terms, set current term | `/coordinator/settings` | ✅ | 2026-11-30 | `saveTerm`, `setCurrentTerm` (`set_current_term()`). e2e `terms.spec.ts`: add, make current, switch back. A new term skips finished students (Completed placement, DUR-24): e2e `terms.spec.ts` and unit `term-placements.test.ts`, 2026-12-07. |
| Settings: checklist items | `/coordinator/settings` | ✅ | 2026-12-07 | `saveStage`. e2e `settings.spec.ts` (DUR-25): the item shows on the student's tracker. |
| Settings: upload / remove a blank form on a checklist item | `/coordinator/settings` | ✅ | 2026-12-07 | `uploadStageTemplate`, `removeStageTemplate`. Encrypted in storage. e2e `settings.spec.ts` (DUR-25): the student downloads it from the tracker (remove: cleanup in the test only). |
| Settings: adviser forms, upload / remove (DUR-20) | `/coordinator/settings?tab=adviser-forms` | ✅ | 2026-12-07 | `uploadAdviserForm`, `removeAdviserForm` (remove: cleanup in the test only, not through the page). Table `adviser_form`. e2e `role-gaps.spec.ts` 4/4, 2026-12-07. |
| Settings: evaluation criteria | `/coordinator/settings` | ✅ | 2026-12-07 | `saveCriterion`. e2e `settings.spec.ts` (DUR-25): a new performance criterion shows on the supervisor's evaluation form. |
| Settings: skill assessment questions | `/coordinator/settings` | ✅ retest | 2026-10-05 | `saveAssessment`. |
| Companies, MOA, postings (backup access) | `/coordinator/companies`, `/moa`, `/postings` | ✅ | 2026-10-28 | Saved as admin. Whether admin keeps this is an open decision. |
| Encode final grade | | not allowed | | Only the program's coordinator can (by design). |

## 6. OSPGE Staff (`ospge`) · `/coordinator/moa`, `/companies`, `/postings`; actions in `app/companies-actions.ts`

| Feature | Page | Status | Last saved | Notes |
|---|---|---|---|---|
| Sign in, lands on MOA page, blocked from other staff pages | | ✅ | 2026-11-10 | Tested 2026-11-10 (section 7 of the change doc). |
| MOA list and save | `/coordinator/moa` | ✅ | 2026-12-10 | `saveMoa`. Hand walk 2026-12-10: a refused MOA keeps the chosen company and status (O4); a forged company gets a plain message (O3). Saved as OSPGE: e2e `ospge.spec.ts` and `lifecycle.spec.ts`; renewal of an expired MOA in `renewal-proofs.spec.ts` (2026-12-07). |
| Partner companies (incl. skill requirements for matching) | `/coordinator/companies` | ✅ | 2026-12-10 | `saveCompany` (hand walk 2026-12-10: no duplicate names, O1; latitude and longitude both or neither and in range, O2; slots 0 or more, O3; `lib/company-rules.ts`), saved as OSPGE in the 2026-11-16 retest and the system review. System review (Q5): the MOA is shown read-only on the company form with a link; it is edited on the MOA page only. |
| Partner list upload (CSV): companies and their MOA expiry dates, with a preview before saving (DUR-14) | `/coordinator/companies/upload` | ✅ | 2026-12-19 | `previewCompanyList`, `saveCompanyList`; rules in `lib/company-list.ts`. OSPGE and admin only. Never deletes; a blank cell erases nothing; a later recorded expiry is kept. e2e `company-upload.spec.ts` 4/4. |
| Internship postings | `/coordinator/postings` | ✅ | 2026-12-10 | `savePosting`. Hand walk 2026-12-10: plain messages for negative slots and forged company or program (O3), dropdowns kept after a refusal (O4), a past closing date is flagged in the message and listed "Closed: date passed" (O5). Edit and close as OSPGE: e2e `renewal-proofs.spec.ts` (2026-12-07). Saved as OSPGE: e2e `ospge.spec.ts` (the test posting is deleted afterwards, so the live database still has 0 postings). |

## Shared, every role

### Sign-in (branch `claude/microsoft-login`, not merged; see `docs/changes/2026-12-18-microsoft-login.md`)

| Feature | Where | Status |
|---|---|---|
| Sign in with Microsoft (MCL tenant and school email only), role from our records | `/login`, `app/auth/`, `lib/session.ts` | ⚠️ 2026-12-18: one real MCL sign-in reached "Not on the practicum list" (account not registered); linking a registered user not yet tested |
| Choose a role, deactivated, not eligible pages | `/account/choose-role`, `/account/status` | ⚠️ 2026-12-18: synthetic-account checks passed (see the change note) |
| Check your details, Something is wrong | `/account/details` | ⚠️ redirect checked; Confirm and the correction request not clicked |
| Request access; coordinator approve/reject | `/account/status`, `/coordinator/access` | 🟡 built, not tested |
| Practicum list CSV with preview | `/coordinator/accounts/upload` | 🟡 checks unit tested (`student-list.test.ts`); not run in the browser |
| Supervisor activation codes and sign-in | `/login/supervisor`, Accounts "Activation code" | 🟡 codes unit tested (`activation.test.ts`); not run in the browser |
| Backup admin sign-in | `/login/backup`, `npm run backup-admin` | 🟡 built, not tested |


| Feature | Status | Notes |
|---|---|---|
| Role check on every page and action | ✅ | `lib/auth.ts`, `lib/access.ts`. Tested per role 2026-11-10. |
| Row-level security (public key reads nothing) | ✅ | Migration 007, deny-by-default. |
| Encrypted grades and evaluations with tamper check (SEC-1) | 🟡 | 2026-12-20: code pushed and migration applied; existing rows not converted, browser tests not run. `lib/sealed.ts`, `tests/sealed.test.ts`. See docs/changes/2026-12-20-encrypt-grades-evaluations.md. |
| Encrypted files with tamper check | ✅ | `lib/crypto.ts`. `npm test` 34/34 pass (2026-11-20; includes the encryption tamper tests). One real tamper detection in the audit log (2026-10-05). |
| In-app notifications | ✅ | 44 in the live database. 2026-12-14: notices about a program's student go to its coordinators only (every active admin only when the program has none; aike, `programNoticeReceivers`). Student, adviser and supervisor read them under the bell (pop-up plus "See all updates": `/student/updates`, `/faculty/updates`, `/hte/updates`); no role's menu repeats the unread count. |
| School look (Montserrat, MCL navy/red) | ✅ | 2026-11-12, `docs/changes/2026-11-12-school-design.md`. |
| Messages | ⏸ Off | One switch in `lib/constants.ts`; data kept. |
