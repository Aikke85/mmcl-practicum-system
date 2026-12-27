# Whole-system review: fixes and staff page redesign, 2026-11-16/17

Branch: `uat/day2`, **not committed**. aike asked on 2026-11-16 for a "full blown assessing and refining" of the whole system, then approved the plan and the recommended answers on 2026-11-17 ("I approve on what you need"). The student UX pass from earlier the same day is included and unchanged except the phone tab label.

Evidence: [docs/status/system-review/findings.md](../status/system-review/findings.md) (what was found), [rubric.md](../status/system-review/rubric.md) (how pages were judged), screenshots in `before/` and `after/` (every page, every role, 1440 px and 390 px). Test scripts: `C:\Users\raikk\Projects\retest-2026-11-16\e2e\`.

No database or migration changes. All test data was synthetic (UAT-TEST) and has been deleted.

## Owner decisions used (2026-11-16, confirmed 2026-11-17)

| # | Question | Answer |
|---|---|---|
| Q1 | Coordinator announcements to "Everyone" / "company supervisors" | Own program only; admin stays school-wide. |
| Q2 | Adviser visit and P/F/C for a student not placed yet | A notice, not a block (workflow A3 is pending). |
| Q3 | Gian's grade "P" from before the grade lock | Kept as is; the lock applies to new saves. |
| Q4 | IRR source notes on the coordinator's student page | Folded behind "Show source". |
| Q5 | MOA on the company form | Read-only with a link; the MOA is edited on the MOA page only. |

## A. Bugs and safety

| # | What was wrong | Fix | Files |
|---|---|---|---|
| B1 | The coordinator's "Mark as done" tick also appeared on **document** steps; one click saved an approved document with no file, unlocking the grade (C2) and blocking the student's upload. | Tick only on plain steps (`isManualStep`); `toggleStep` refuses document, automatic and other-program steps. 3 unit tests. | `lib/steps.ts` (new), `tests/steps.test.ts` (new), `components/practicum/Tracker.tsx`, `app/coordinator/actions.ts` |
| B2 | A coordinator's "Everyone" reached the whole school (other programs, admin, OSPGE); "All company supervisors" reached every company. | Coordinators: "Everyone in my program" (its students, advisers and its interns' supervisors) and "Company supervisors of my interns". Every audience skips deactivated accounts and duplicates; an empty audience sends nothing. | `app/coordinator/actions.ts` (`broadcast`), `app/coordinator/notifications/page.tsx` |
| B3 | A refused form lost everything typed (journals up to 8,000 characters, visit notes, remarks). | `KeepDraft`: saves a form's text fields for this tab when it is sent, puts them back after `?error=`, forgets them after `?ok=`. Never stores hidden, file, password, radio, checkbox or select fields. Added to 20 forms. | `components/ui/KeepDraft.tsx` (new) and the forms below |
| B4 | A refused company proposal still created a company; the same name made duplicates. | Limits checked first; an existing company with the same name (case-insensitive) is reused. | `app/student/actions.ts` |
| B5 | Text length was limited only in the browser. | `str()` caps every value at 8,000 characters on the server. | `lib/flash.ts` |
| B6 | End date before start date and 0 or negative required hours were accepted. | Refused with a message. | `app/coordinator/actions.ts` |
| B7 | Raw dates in notifications ("Week of 2026-09-21"). | `formatDate` in notifications and save messages. | `app/student/actions.ts`, `app/hte/actions.ts` |
| B8 | `decideEndorsement` read the request before checking the role. | Role first. | `app/coordinator/actions.ts` |
| B11 | **Found during the redesign:** the Audit Log showed coordinators every entry in the school, with email addresses. | Coordinators see actions by people in their own program (its students, advisers, coordinators and its interns' supervisors); admin sees all. | `app/coordinator/audit/page.tsx` |
| — | MOA could be edited in two places; saving a company could reset its MOA. | Company form shows the MOA read-only with a link to the MOA page; `saveCompany` only touches the MOA when MOA fields are sent. Expired MOAs read "Expired …". | `components/practicum/CompanyForm.tsx`, `app/companies-actions.ts`, `components/practicum/CompanyTable.tsx` |
| — | Supervisor's home counted journals the adviser had already closed as "to review". | Same rule as the trainee page. | `app/hte/page.tsx` |

## B. Accessibility (WCAG 2.2 AA)

- **Contrast (1.4.3):** `muted` `#6B7280` → `#5B6472`, `muted-light` `#6E7682` → `#5F6673` (5.1–6.0:1 on every background they sit on). Fixed 38 failing page views. `tailwind.config.ts`.
- **Keyboard (2.1.1):** scrolling tables are focusable regions with a label. `components/ui/Form.tsx` (`Table`), `components/practicum/SipReport.tsx`, `app/coordinator/reports/page.tsx`.
- **Error prevention (3.3.4):** "Are you sure?" on the final grade, the adviser's P/F/C and the supervisor's performance evaluation (`RatingForm` `confirm` prop).
- **Target size (2.5.8):** the new text buttons ("Undo", "View letter") have a 24 px tap area.

## C. Staff pages redesigned (same language as the student Home)

Shared: `components/practicum/StaffLead.tsx` (new) gives every staff page about one student a navy lead block: the **student's name** as the heading, **"Needs you now"** links that jump to what is waiting, and hours plus company/adviser/supervisor on the right. Below it, plain sections with one white sheet per list and statuses as coloured words (`ReviewWord` in `components/practicum/Attendance.tsx`). Desktop now has **"← Back to …"** above the page title on detail pages (`components/layout/AppShell.tsx`; phones already had the arrow).

- **Adviser, `/faculty/students/[id]`:** order is journals, visits, P/F/C, time record, evaluations, progress (documents folded inside). One status per week ("Needs your review", "Waiting for the company supervisor", …). Not-placed notice on the visit and P/F/C forms (Q2). "HTE performance evaluation" → "Company supervisor's evaluation of the student"; "Student's host evaluation" → "Student's rating of the company".
- **Company supervisor, `/hte/trainees/[id]`:** days to review first (approve all only when 2+), journals to review first, settled days **grouped by week with totals** (folded), "Undo" as a small link instead of a full button per day, attendance, evaluation.
- **Coordinator, `/coordinator/students/[id]`:** documents to review first, then placement, checklist, grade (missing documents link to their row), read-only records, student details. IRR source notes folded (Q4); "Reviewed by: Not specified in the IRR" no longer shown.
- **Coordinator, Endorsements:** "Letters issued" (Student → Company, newest first, only "Waiting for the company" as a pill) and a folded list of requests that were withdrawn or not approved.
- **Coordinator, Audit Log:** 50 entries per page with Newer/Older, sign-ins hidden unless "Include sign-ins" is ticked, scoped as in B11. Phone height 49,255 px → 8,608 px.
- **Coordinator, Students:** the program picker shows only when there is more than one program (admins).
- **Coordinator, Faculty Assignment:** plain wording instead of "2016 IRR" and "matrix W-5".
- **Admin, Settings:** departments can be edited in place (were add-only).
- **Student phone tab:** "Requirements" shows as "Docs" in the bottom bar (was cut off as "Requireme…"); the menu and page title are unchanged.

## Verification (production build, `next build` + `next start`)

| Check | Result |
|---|---|
| End-to-end lifecycle, 6 roles, through the UI, each step checked in the DB and audit log (`lifecycle.mjs`) | **44 of 44 pass** |
| Phase A re-checks (`verify-phaseA.mjs`): B1 page and forged request, B2 both audiences, B3 draft restored, B7, axe on 10 previously failing pages | **7 of 7 pass** |
| Audit Log scope and paging (`verify-audit.mjs`) | Coordinator sees no one outside BSIT; admin sees all |
| Tampered server-action calls (`tamper.mjs`) | **21 of 21 refused**, no DB change |
| Refused pages leaking data in raw HTML (`verify-leak.mjs`) | **0 of 27** |
| Coordinator password reset on admin, OSPGE, other program's adviser (`repro-reset.mjs`) | All refused |
| axe-core 4.10 WCAG 2.2 AA, all roles, 1440 and 390 px (`sweep.mjs after`) | **126 page views, 0 violations** (before: 43 page views with violations); 0 sideways scroll; 0 console errors; 0 unlabeled inputs |
| `npm test` | 20 of 20 |
| `npx tsc --noEmit`, `npm run lint`, `npm run build` | Pass (lint: 0 errors, the old `<img>` warning) |

## Data notes

- The lifecycle test used letter **END-2026-0007**; the next real letter is END-2026-0008.
- 3 leftover "A practicum student was assigned to you" notifications for Prof. Ramon pointed to deleted test placements; removed 2026-11-17. `uat-cleanup.mjs` now removes linked notifications too.
- Gian's grade "P" (encoded before C2) is unchanged (Q3).

## Workflow note

`next dev` crashed and served `__webpack_modules__[moduleId] is not a function` after a `next build` ran on the same `.next` folder. Stop `dev` before `build`, and delete `.next` when switching. Not an app bug.

## To undo

Everything is uncommitted. The student UX pass alone is in `C:\Users\raikk\Projects\retest-2026-11-16\backup-student-ux-2026-11-16.patch` (plus `backup-untracked\`); `git diff` shows this review's changes on top of it.
