# Administrator (`admin`): walkthrough ledger

Method: [METHOD.md](METHOD.md). Settings: [PROJECT.md](PROJECT.md).

Walked overnight 2026-12-14 by Claude while aike slept ("do every user and every function"). The function list was built from `docs/status/features-by-role.md` section 5 and the admin menu; **it was not shown to aike before walking** (aike asleep). No verdict is aike's yet, so every function is at most level 1.

The administrator has every coordinator page for every program (walked in [coordinator.md](coordinator.md) as Maria) and the OSPGE pages as a backup (walked in [ospge.md](ospge.md)). This ledger covers what only the administrator has, plus the school-wide reach.

Demo account: Alex Admin (demo), `2099aadmin@live.mcl.edu.ph`. Receiver used: Ana Reyes (demo supervisor). Every sign-in was printed by the test or the sweep.

Build walked: `fac3acf` plus the uncommitted walk changes in the folder (production build, `npm start`, localhost:3000), 2026-12-14.

## Ledger

| # | Function | Page | Level | Handoff | Open |
|---|---|---|---|---|---|
| 1 | Sign in, Dashboard for every program | `/coordinator` | 2 Accepted | receives only (every staff notice: D2) | — |
| 2 | Settings: departments | `/coordinator/settings` | 2 Accepted | none | — (MF1 built) |
| 3 | Settings: programs (hours, endorsement limit, phase lock) | `/coordinator/settings` | 2 Accepted | data only (proven `settings.spec.ts`) | — (MF1 built) |
| 4 | Settings: terms, make current | `/coordinator/settings` | 2 Accepted | not run (making a term current is off-limits tonight) | — (MF1 built) |
| 5 | Settings: checklist items and blank forms | `/coordinator/settings?tab=…` | 2 Accepted | data only (proven `settings.spec.ts`) | — (MF1 built) |
| 6 | Settings: adviser forms (DUR-20) | `/coordinator/settings?tab=adviser-forms` | 2 Accepted | data only (proven `role-gaps.spec.ts`) | — |
| 7 | Settings: evaluation criteria | `/coordinator/settings?tab=…` | 2 Accepted | data only (proven `settings.spec.ts`) | — |
| 8 | Settings: skill assessment questions | `/coordinator/settings?tab=…` | 2 Accepted | data only | — (MF1 built) |
| 9 | Announcements, school-wide | `/coordinator/notifications` | 4 Locked | proven 2026-12-14 (all company supervisors) | — |
| 10 | Staff accounts (coordinator, OSPGE, admin) | `/coordinator/accounts` | 2 Accepted | not run (creates accounts) | — |
| 11 | Companies, MOA, postings (backup) | OSPGE pages | 2 Accepted | see ospge.md | — |
| 12 | Final grade | — | 2 Accepted | not allowed for the admin (by design) | — |
| 13 | Profile, FAQ, phone layout | all | 2 Accepted | none | — (MQ1 checked: scrolls) |

## Machine check (whole role)

2026-12-14: `SWEEP=1 SWEEP_ROLES=admin`, 4 pages at 1366 and 390 px: **2 items, `old-word` "CCIS" on Settings** at both widths [Test sweep.spec.ts, `tour-shots/admin/sweep.json`]. It is the department row "CCIS · College of Computer and Information Science" in the data, not a label: no finding (CLAUDE.md 1: CCIS stays unless aike asks).

## Handoff tests

Settings actions send **no notices** [Code: `saveDepartment` … `saveAssessment` in `app/coordinator/actions.ts`]; what they hand over is data that is already proven by `settings.spec.ts` (DUR-25: a new program on Accounts, a checklist item on the student tracker, a blank form the student downloads, a criterion on the supervisor's form) and `role-gaps.spec.ts` (adviser forms). Not repeated tonight: each would add a row to the shared settings.

`tests/e2e/handoffs/admin.spec.ts`, 1 test, **1 passed** 2026-12-14; the announcement and notices deleted after [Test].

## Cards

### 1. Sign in, Dashboard
First look: the same dashboard as the coordinator's, for every program (27 students this term, 18 with a company on the phone) [Seen phone menu screenshot]. Menu adds Companies (MOA, Companies, Company ratings, Postings) and Settings [Seen laptop].
Handoff: receives every staff notice of every program (the D2/D4/D6 question; proven for P/F/C, acceptance and evaluation in the adviser and supervisor walks).
XF1 built (every staff role): the menu no longer repeats the unread count beside Dashboard; the bell carries it.
Verdict: Refine (Claude's call on aike's delegation, 2026-12-14)
Trust: 2 Accepted (receives only)

### 2–5, 7–8. Settings
Task: "I want to set up the programs and the checklist for the term."
Files: `app/coordinator/settings/page.tsx`, `app/coordinator/actions.ts` (settings section)
First look: a yellow note that the settings were pre-filled from the reference documents and must be reviewed before real use; tabs Programs and terms / Checklist and documents / Adviser forms / Evaluation criteria / Skill assessment; Departments (CAS, CCIS, TBD) editable in place; Programs as rows with their source ("Source: Not yet known for BSIT (matrix T-1b)"); Add a program; Terms with "Make current" [Seen laptop, `tour-shots/admin/laptop/coordinator-settings.png`]. Every pre-filled value shows its source, in line with CLAUDE.md 6.
Machine check: only the CCIS data word [Test sweep].
Developer look: the number fields are checked on the server (hours 0–10000, endorsement limit 1–50, order 0–9999, term dates) and the criterion fields (120 / 300) match the form [Code]. **The text fields of departments, programs, terms, checklist items and the skill assessment have a `maxLength` in the form but no limit on the server**, and the database columns have no limit either (MF1) [Code, Seen SQL]. The form never gets refused, so no user sees an error; a request sent outside the form could save longer text.
Not checked: the other four tabs' screenshots (only the first tab is in the sweep); saving anything (not repeated tonight).
MF1 fixed (2026-12-14): every Settings text field's server limit now equals its form `maxLength`, from one list, `SETTINGS_FIELDS` in `lib/settings-rules.ts` (departments: code 20, name 200; programs: code 20, name 200, the three source notes 300; terms: name 80; checklist items: title 200, code 40, responsible 150, description 500, source 300, verification 200; criteria: section 120, criterion 300, source 300; assessment: title 200, source 300), checked by `settingsTooLong` in each save action of `app/coordinator/actions.ts`. Card 7 (criteria) gained the source limit too. Assessment question items have no form limit, so none was added. [Test] "MF1" ×2 (failed first, pass): each form's maxLength equals the list; each action refuses max+1.
Verdict: Refine (Claude's call on aike's delegation, 2026-12-14). Making a term current is still not run (off-limits).
Trust: 2 Accepted

### 6. Adviser forms
No adviser form is in the database (0 rows), so the coordinator's Send (coordinator.md 23) cannot be walked. Uploading one is this tab's job; proven by `role-gaps.spec.ts` earlier and not repeated tonight.
Verdict: Good (Claude's call on aike's delegation, 2026-12-14)
Trust: 2 Accepted

### 9. Announcements, school-wide
Task: "Tell every company supervisor about the evaluation forms."
First look: the admin's audiences read "All my students", "All practicum advisers", "All company supervisors", "Everyone" (school-wide) [Code; the label "All company supervisors" Seen by the test].
Task path: "All company supervisors", "[walk-test] School-wide supervisor briefing" → Send (confirm) → "Sent to n people." [Test].
Handoff: the receivers are exactly the active company supervisors of every program (checked beforehand that all are demo accounts); Ana sees it on her home [Test "Admin broadcast"]. Announcement deleted after.
Not checked: "Everyone" (it would reach every account, not only demo ones).
Verdict: Good (Claude's call on aike's delegation, 2026-12-14)
Locked again: "Admin 9" passed in the full handoff run, 2026-12-14 [Test].
Trust: 4 Locked

### 10. Staff accounts
Proven earlier by `staff-accounts.spec.ts` (the admin creates coordinator, OSPGE and admin accounts; each signs in). Not run tonight (creates accounts in the shared database).
Verdict: Good (Claude's call on aike's delegation, 2026-12-14). Still not run (creates real accounts).
Trust: 2 Accepted

### 11–12. Backup OSPGE pages; final grade
Backup pages: same as ospge.md. Final grade: only the program's coordinator encodes it (`encodeGrade`, `lib/grade-rules.ts`) [Code].
Verdict: Good (Claude's call on aike's delegation, 2026-12-14)
Trust: 2 Accepted

### 13. Profile, FAQ, phone layout
Sweep 0 items apart from CCIS [Test sweep]. The phone's More sheet lists every page by group [Seen `tour-shots/admin/phone/more-menu.png`]; in that full-page screenshot the sheet ends at "Support" with Profile and FAQ cut in half (MQ1).
MQ1 checked (2026-12-14): at 390 px the admin's More sheet is taller than the screen (801 against 717 px) and scrolls; Profile and FAQ come into view [Test, scratch screenshot check; Seen `tour-shots/verdicts-2026-12-14/admin-more-bottom-390.png`]. The student's sheet fits without scrolling (529/529). No fix needed.
Verdict: Good (Claude's call on aike's delegation, 2026-12-14)
Trust: 2 Accepted (no handoff)

## Findings

Status 2026-12-14 (Claude's call on aike's delegation): built MF1; MQ1 checked (the sheet scrolls, no fix needed). Proof on cards 2–5, 7–8 and 13.

| ID | Kind | User's words | What | Proposal |
|---|---|---|---|---|
| MF1 | Fix (your rule CLAUDE.md 16: queued) | — | Settings text fields have a form limit but no server limit: department code 20 / name 200; program code 20 / name 200 / three sources 300; term name 80; checklist item title 200, code 40, responsible 150, description 500, source 300, verification 200; assessment title 200 / source 300; adviser form name is checked (150). | Add the same limits on the server (`tooLongProblem`), with a unit test, like the 2026-12-11 sweep did for the other forms. Admin-only, so low risk. |
| MQ1 | Not checked | "Can I reach Profile on my phone?" | The More sheet looks cut at Support in the full-page screenshot; a full-page capture of a fixed sheet is not reliable, so this may be the screenshot, not the page. | Check by hand on a phone (scroll the sheet) before calling it a bug. |

No bugs fixed in the admin walk.
