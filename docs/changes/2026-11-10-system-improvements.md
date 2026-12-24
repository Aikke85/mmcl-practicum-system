# System improvements, 2026-11-10

Branches: the work was done and tested on `claude/jarvis-improve-2026-11-10` (built on `fix/legion`), which stays as the testing branch. On 2026-11-10 the same commits were pushed to `feature/coordinator`, the main branch the live Vercel site uses.

This file is the source for the documentation of this round of changes. Each section says what changed, why, where it is in the code, and how to check it.

## Contents

1. [Summary](#1-summary)
2. [User roles](#2-user-roles)
3. [Bug fix: coordinator could not open a student](#3-bug-fix-coordinator-could-not-open-a-student)
4. [Skill match: no more "100% match" on every company](#4-skill-match)
5. [UX and accessibility changes](#5-ux-and-accessibility-changes)
6. [Database change](#6-database-change)
7. [How it was tested](#7-how-it-was-tested)
8. [Open decisions](#8-open-decisions)
9. [Commits](#9-commits)
10. [Later the same day: accounts form, Settings and Checklist and documents](#10-later-the-same-day-accounts-form-settings-and-checklist-and-documents)

## 1. Summary

| Area | Change |
|---|---|
| Roles | Role names now follow the seniors' E-Practicum. A sixth role, OSPGE Staff, handles partner companies, MOAs and postings. |
| Bug fix | Clicking a student in the coordinator's Students list now opens the student's page. It was broken on the live site too. |
| Skill match | Companies a student fully meets show "Meets all requirements · skill fit N%" and are ranked by fit, instead of all showing "100% match". |
| UX | Two passes from the UX review of 2026-11-08: confirmations, bigger tap targets, labels for screen readers, keyboard focus, empty states, consistent tabs, phone layout fixes. |
| Database | One migration adds the `ospge` role to the allowed roles. No existing data was changed. |

## 2. User roles

The owner decided on 2026-11-10 to name the roles the way the seniors' E-Practicum (2018) did, and to give the MOA office its own role. The role keys stored in the database and used in the code did not change. Only the names shown on screen did.

| Shown as | Key in code | Was shown as | Where they land |
|---|---|---|---|
| Student Intern | `student` | Student | `/student` |
| Practicum Adviser | `faculty` | Faculty Adviser | `/faculty` |
| Practicum Coordinator | `coordinator` | Practicum Coordinator / Program Chair | `/coordinator` |
| Company Supervisor | `hte` | HTE Supervisor | `/hte` |
| OSPGE Staff (new) | `ospge` | (none) | `/coordinator/moa` |
| Administrator | `admin` | Administrator | `/coordinator` |

**Why OSPGE.** The Office for Strategic Partnerships and Global Engagement (OSPGE) is the current name of the office E-Practicum called the Office for External Programs (OEP). In E-Practicum the OEP was its own user type: it added partner companies with an MOA, tracked MOA status and duration, and posted internship openings tagged with skills. Before this change our Administrator did that job.

### What each role can open

| Page | Student Intern | Practicum Adviser | Practicum Coordinator | Company Supervisor | OSPGE Staff | Administrator |
|---|---|---|---|---|---|---|
| Own portal | Yes | Yes | Yes | Yes | Yes | Yes |
| Students, endorsements, requirements, adviser assignment, reports, announcements | No | Own advisees | Own program | Own trainees | No | All programs |
| Companies | Browse only | No | No | No | All | All (backup) |
| Internship postings | Browse only | No | No | No | All programs | All programs (backup) |
| MOA | No | No | No | No | Yes | Yes (backup) |
| Accounts, settings, audit log | No | No | Accounts for own program | No | No | Yes |
| Messages, FAQ | Yes | Yes | Yes | Yes | Yes | Yes |

Only an Administrator can create Practicum Coordinator, OSPGE Staff and Administrator accounts.

OSPGE Staff can message coordinators, administrators and other OSPGE staff. Coordinators can now also message OSPGE staff.

**Follow-up the same day (owner decision):** Practicum Coordinators no longer have the Companies and Postings pages, because the OSPGE handles partner companies. Coordinators still see each company's name and MOA status where they need it: on endorsement requests and when placing a student. Postings that coordinators created earlier stay visible to students and can be edited by OSPGE staff or an administrator.

### Where it is in the code

- `lib/types.ts`: `Role` includes `"ospge"`.
- `lib/constants.ts`: `ROLE_LABEL` (names on screen) and `ROLE_HOME` (landing page).
- `lib/auth.ts`: `requireCompanyStaff()` (ospge, admin), `requireMoaStaff()` (ospge, admin) and `requirePortalStaff()` (coordinator, admin, ospge: the portal shell only), next to the existing `requireStaff()` (coordinator, admin).
- `app/coordinator/layout.tsx`: the coordinator portal shell now admits OSPGE staff. This is safe because every other coordinator page and action still checks `requireStaff()` itself, directly or through `coordinatorRows()` in `lib/coordinator.ts`.
- `app/coordinator/companies/page.tsx`, `app/coordinator/postings/page.tsx`, `app/coordinator/moa/page.tsx`, `app/companies-actions.ts`: use the new checks. OSPGE staff work across every program, like an administrator.
- `components/layout/RoleShell.tsx`: the OSPGE menu (MOA, Companies, Postings, Messages, FAQ). The coordinator menu no longer has Companies or Postings; the admin menu adds MOA, Companies and Postings after Faculty Assignment.
- `lib/contacts.ts`: who OSPGE staff can message.
- `app/coordinator/accounts/page.tsx`, `app/coordinator/actions.ts`: administrators can create OSPGE accounts. OSPGE staff have a `users` row only, with no extra role table, like administrators.
- `app/messages/*`, `app/faq/*`: OSPGE staff allowed.
- Text across pages, reports and CSV exports: "HTE supervisor" became "Company supervisor" and "Faculty adviser" became "Practicum adviser".

## 3. Bug fix: coordinator could not open a student

**Symptom.** On the deployed site, clicking a student in the coordinator's Students list did nothing. Typing the student's address worked.

**Cause.** Going from `/coordinator/students` to `/coordinator/students/[id]` only changes a page below the coordinator's single loading screen (`app/coordinator/loading.tsx`). With no loading screen at the new page, the app waited for the whole student page before switching, and that switch never completed. Adviser and company supervisor detail pages were not affected, because their lists live one level higher.

**Fix.** `app/coordinator/students/[id]/loading.tsx` adds a loading screen for the student page. The click now shows "Loading…" at once and the student about 2 seconds later. Any future list page with a sibling `[id]` page needs the same file.

**Check.** On a production build, log in as the coordinator, open Students and click Open on any student.

## 4. Skill match

**Symptom.** Testers saw "100% match" on every company. The score is the share of a company's minimum skill levels the student meets, so a student who clears every minimum scores 100% everywhere.

**Change.**
- A company the student fully meets now shows **"Meets all requirements · skill fit N%"**. Skill fit is the student's average level (out of 5) in the skills that company asks for. It shows which companies use the student's strongest skills.
- Companies are ranked: fully met first, then by match, then by skill fit.
- Partly met companies still show "N% match".
- The rule is still rule-based, with no AI. The required levels come from each company's or posting's documented requirements.

**Where.** `lib/alignment.ts` (`alignment`, `compareFit`), used by `lib/recommend.ts` and `app/student/companies/page.tsx`. Unit tests: `tests/alignment.test.ts`.

**Note.** The meaning of the score is still an open question for the E-Practicum authors (author interview question 7).

## 5. UX and accessibility changes

These come from the MK3 Stylist review of 2026-11-08 (`reviews/ux-refinement-2026-11-08.md` in the project files). Finding numbers refer to that review.

### First pass (commit f3a816c)

- The menu highlights the right section on detail pages, so adviser and company supervisor detail pages get the phone back arrow (finding 1).
- Deactivate account, Make current term and Send announcement ask before acting (2, 3, 15).
- Unread notifications open on the student dashboard, so the bell link lands on them (4).
- Messages on a phone open straight to the conversation, at the newest message (5, 6).
- 44px header icon buttons, and link-buttons use the shared button styles (7, 8, 9).
- Labels for screen readers on filters and review inputs (10, 11).
- Readable MOA and skill-cluster names (16, 17).

### Second pass (commit 6b2136a)

| Finding | Change | Main files |
|---|---|---|
| 12 | 1 to 5 rating buttons: 40px, visible keyboard focus, grouped per criterion for screen readers | `components/practicum/RatingForm.tsx` |
| 18 | Skill assessment answer chips 40px tall | `app/student/assessment/page.tsx` |
| 14 | After approving or rejecting, the company supervisor returns to that time record or journal instead of the top of the page | `lib/flash.ts` (redirects keep `#anchors`), `app/hte/actions.ts`, `app/hte/trainees/[id]/page.tsx` |
| 13 | Edit panels in tables are left-aligned and fit on phones | `components/practicum/CompanyTable.tsx`, postings and MOA pages |
| 19 | Checklist toggles have a larger tap area and a clear name | `components/practicum/Tracker.tsx` |
| 20, 25 | "Mark all read" uses the shared button; unread notifications are bold and announced | `components/practicum/Notifications.tsx` |
| 21 | Settings, MOA and report chips share one style and mark the current one | settings, MOA and reports pages |
| 22, 23 | Empty lists use the shared empty card | Requirements, Tracker, CompanyMap, student page, accounts, settings |
| 24 | Buttons say "Sending…" or "Uploading…" while working; adviser announcements ask before sending | messages, announcements, `Requirements.tsx` |
| 26 | Correct heading level in the requirements list | `Requirements.tsx` |
| 27, 28 | Clearer company supervisor banner; journal "available once placed" note | `app/hte/page.tsx`, `app/student/reports/page.tsx` |
| 29 | Raw hex colors replaced with theme tokens (new `track` color) | `tailwind.config.ts`, `Bar.tsx`, `Pill.tsx` |

Partly done: on a laptop, an edit panel inside a wide table can still open to the right and need a sideways scroll. A full fix means moving the edit form out of the table.

## 6. Database change

| Migration | What it does | Applied |
|---|---|---|
| `supabase/migrations/20261110122637_ospge_role.sql` | Replaces `users_role_check` so `role` may also be `ospge` | 2026-11-10, to the `practicum-dev` Supabase project, with the owner's approval |

The `practicum-dev` project is the database the deployed site also uses, so the role is already there. No existing rows were changed.

Demo account added by `npm run seed:demo` (`scripts/seed.mjs`): **2099oospge@live.mcl.edu.ph**, password in `.env.local`, `DEMO_PASSWORD`, like every demo account.

To undo the role: deactivate or delete any OSPGE accounts, then restore the old check with the list `('student', 'faculty', 'coordinator', 'hte', 'admin')`.

## 7. How it was tested

All checks ran on 2026-11-10 on the PC, against a production build (`npm run build` then `next start`) using the demo accounts.

| Check | Result |
|---|---|
| `npx tsc --noEmit` | No errors |
| `npm run lint` | 0 errors, 1 old warning (an `<img>` on the printable endorsement letter) |
| `npm test` | 11 of 11 pass (encryption and skill match) |
| `npm run build` | Compiles |
| Every menu page for all 6 roles (50 pages) | All load, with no error screen, redirect or console error |
| OSPGE blocked pages (Students, Accounts, Settings) | Sent back to MOA with "Your account can't open that page" |
| Coordinator opening MOA | Blocked |
| Clicking into a student: coordinator (Students list and dashboard), adviser, company supervisor | Opens in about 2 to 5 seconds |
| Role name under each user's name | Practicum Adviser, Practicum Coordinator, Company Supervisor, OSPGE Staff, Administrator (students show their student number) |

**How to check by hand:** run `npm run build` and `npm start`, then log in with the demo accounts (password in `.env.local`, `DEMO_PASSWORD`):

- Student Intern: `2099gstudent@live.mcl.edu.ph`
- Practicum Adviser: `2099radviser@live.mcl.edu.ph`
- Practicum Coordinator: `2099mcoordinator@live.mcl.edu.ph`
- Company Supervisor: `northpeak@example.com`
- OSPGE Staff: `2099oospge@live.mcl.edu.ph`
- Administrator: `2099aadmin@live.mcl.edu.ph`

Testing note: the desktop app's browser pane pauses pages while it is hidden, which leaves pages stuck on "Loading…". Test in a normal browser window.

Not checked: color contrast, print layouts, and saving forms as the OSPGE role. The OSPGE pages were opened, but no company, MOA or posting was saved as OSPGE.

## 8. Open decisions

- Whether company supervisors must give a reason when they reject a time record or journal (UX review finding 30).
- Whether a final grade stays locked until all requirements are done.
- Whether administrators should keep MOA access now that OSPGE has it. They keep it for now, as a backup.
- The manuscript spells the office "OSPAGE". The system uses OSPGE.
- The portal name set for each role (for example "OSPGE Portal") is not shown anywhere on screen. Only the role name under the user's name is.

## 9. Commits

| Commit | What |
|---|---|
| f3a816c | UX pass 1 (from branch `claude/project-thread-fjgwph`) |
| 7981e68 | Fix: coordinator Students list click |
| 6b2136a | UX pass 2 and clearer skill match |
| 80c46d7 | Role names follow E-Practicum; OSPGE role |
| 9a11c8e | OSPGE can open Messages and FAQ; migration file named after the applied version |
| (this commit) | This document and code comments |

## 10. Later the same day: accounts form, Settings and Checklist and documents

Owner decisions on 2026-11-10, built on the testing branch only.

**Create an account changes with the role.** You pick the role first, and only that role's fields appear. Every role gets name, email and a temporary password.

| Role | Extra fields |
|---|---|
| Student Intern | Program, student number, section, year level |
| Practicum Adviser | Program, maximum advisees |
| Practicum Coordinator | Program |
| Company Supervisor | Company, position |
| OSPGE Staff, Administrator | None |

A coordinator sees their own program filled in instead of a picker, and is offered only Student Intern, Practicum Adviser and Company Supervisor. The server action (`createAccount`) still checks every rule. Code: `components/practicum/AccountForm.tsx`.

**Settings is Administrator-only.** The school sets the checklist, evaluation criteria and skill assessment; the Practicum Coordinator follows them. Coordinators lost Settings, including the checklist and skill assessment they could edit before (`saveStage` and `saveAssessment` now require an admin).

**Checklist and documents (new coordinator page, `/coordinator/checklist`).** It replaces Settings in the coordinator menu, as a read-only reminder of what the school requires, like the IRR but inside the system. For each step and document, grouped by phase, it shows the form code, the title, the description and the source. The source stays so coordinators can check an item against the school's current mandate. After owner feedback the type tags and "Handled by" were removed, since experienced coordinators already know them.

**Blank forms: download and send.**
- The Administrator uploads the school's blank form for a checklist item in Settings > Checklist and documents (PDF, Word, JPG or PNG, up to 4 MB). It is encrypted in storage like every other file. It can be replaced or removed.
- On Checklist and documents, items that are forms (documents the student submits, such as OVPAA-030A) have **Send** and **Download** buttons on the right. Until the Admin uploads the blank form they are greyed out, with "The admin hasn't uploaded this form yet." Steps that are not forms have no buttons. **Send** opens a small box to choose the recipients: the coordinator's student interns, the practicum advisers in their program, or the company supervisors of their interns, with an optional note. Sending creates an announcement whose notification links to the download.
- Any signed-in user can download a form from its link (`/api/templates/<item id>`), because blank school forms hold no personal data.
- Code: `app/coordinator/forms-actions.ts`, `app/api/templates/[id]/route.ts`, `app/coordinator/checklist/page.tsx`, the Settings checklist tab, and `components/practicum/Notifications.tsx` (download links open as plain links).

**Database change:** `supabase/migrations/20261110140611_stage_templates.sql` adds four optional columns to `pre_deployment_stage` (`template_path`, `template_hmac`, `template_name`, `template_mime`). Applied to `practicum-dev` on 2026-11-10 with the owner's approval. No existing data changed. To undo: drop the four columns.

**Tested on a production build:**
- Administrator uploaded a test PDF to a checklist item.
- Coordinator saw it on Checklist and documents (24 items) and downloaded it (200, application/pdf, the original file name).
- Coordinator sent it to "Practicum advisers": 1 person.
- The adviser got the notification and downloaded the form from its link.
- The test form was then removed again.
- The coordinator is sent back from Settings.
- The account form shows the right fields for every role, for both a coordinator and an admin.
- Every menu page for all six roles loads, with no errors.

**Not built:** students do not yet see a "Download blank form" link on their own Requirements page; they get forms only when a coordinator sends them.
