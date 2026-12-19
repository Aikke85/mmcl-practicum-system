# Still to build, on hold, and open decisions

Checked 2026-11-21 (updated 2026-11-17 Day 2, and 2026-11-20 for the coordinator review). When an item is done, move it into [features-by-role.md](features-by-role.md) with its proof.

## A. Not built yet

| # | What | Who uses it | Why it matters | Notes |
|---|---|---|---|---|
| A1 | **Real skill assessment instrument** (the questions) | Student, Admin | The recommendation (capstone's second lead) is only as good as these questions. | The scoring and matching logic *is* built (`lib/alignment.ts`, rule-based, unit tested). The seeded questions are placeholders. Admin can replace them in Settings, so this needs content (an approved instrument, TOPCIT-based per the manuscript), not code. |
| A2 | ~~Students download blank forms on their own Requirements page~~ **Built 2026-11-17 (Day 3) on `uat/day2`, not merged.** | Student | Students depend on a coordinator to send each form. | Link in `components/practicum/Requirements.tsx` to the existing `/api/templates/[id]`. |
| A3 | Password reset by email ("Forgot password?") | Everyone | Users who forget a password need staff to reset it by hand. | Staff hand reset exists (`resetPassword`). |
| A4 | Email or SMS notifications | Everyone | Notifications are in-app only. | |
| A5 | Official letter and report templates | Coordinator | Endorsement letter and the 4 reports use project layouts. | Needs the school's templates. |
| A6 | Honorarium requests | Adviser, Coordinator | Only a visit list for honoraria exists. | Listed under "Not included" in `SETUP.md`. |
| A7 | `training_plan` and `student_status_log` tables | | Tables exist in the database, no app code uses them. | |
| A8 | Automated end-to-end tests | Team | **Done 2026-11-17, extended 2026-11-20 (uncommitted):** `npm run e2e` (Playwright + axe: access, accessibility, forms, full lifecycle, students monitoring, grade sheet); 34 unit tests (`npm test`); CI runs unit, lint, types, build on every push. | Still to do: a separate test database, so e2e can also run in CI. |
| A10 | Backups | Admin | Supabase Free has no automatic backups. `npm run backup` (read-only, keeps 14 days) is ready but **not run yet**; a daily scheduled task needs aike's go. | Leaked-password protection needs Supabase Pro. |
| A11 | Remaining forms on the GOV.UK error pattern | Everyone | 5 forms converted (DTR, journal, endorsement, upload, supervisor review). Others still use the top banner + `KeepDraft`. | Convert when each form is next changed (style guide §5). |
| A12 | Usability test rounds with real users | aike | Kit ready: `docs/status/uat/usability-test-script.md` and `sus.md`. | 5 people per role, fix, retest. |
| A9 | Edit panel inside wide tables on laptops | Staff | Can still need a sideways scroll. | Partly fixed 2026-11-10; full fix is moving the form out of the table. |
| A13 | **Role review gaps** (aike, 2026-12-07) | Student, Adviser, Supervisor, Admin | Below what each role must do (system-definition 3a). | Part 1 ✅ 2026-12-07: PRE-10, DUR-20, DUR-21, DUR-22 (`role-gaps.spec.ts`); DUR-23 dropped by aike. Part 2 ✅ 2026-12-07: DUR-24 (finished = Completed, aike) and DUR-25 (`settings.spec.ts`). The proofs in system-definition 4.7 ✅ 2026-12-07. Roadmap package 8 ✅; full e2e 300/300 on 2026-12-08. |

## B. On hold (waiting for aike's go)

| # | What | Notes |
|---|---|---|
| B1 | **SIP Report "option B"**: coordinator submits a frozen copy to OSPGE; OSPGE marks it Received or Returns it with remarks. | Needs a new database table. Today the SIP report is view and CSV only. |
| B2 | Messages back on | Off on purpose (2026-11-11, matches E-Practicum). Set `MESSAGING_ENABLED = true` in `lib/constants.ts` to restore. |

## C. Open decisions for aike

| # | Question | What the code does now |
|---|---|---|
| C1 | ~~Must a Company Supervisor give a reason when rejecting a DTR day or journal?~~ **Decided 2026-11-16 by aike: yes.** | Built on `uat/day2` (not merged): required in the browser and in `reviewTimeRecord` / `verifyJournal`. See `docs/changes/2026-11-17-uat-day2-fixes.md`. |
| C2 | ~~Does the final grade stay locked until all requirements are done?~~ **Decided 2026-11-16 by aike: yes.** | Built on `uat/day2` (not merged): `encodeGrade` refuses a grade while any required document is not approved; clearing is allowed; the student page lists what is missing. |
| C7 | DTR lunch break. **Decided 2026-11-16 by aike (per their professor):** the 1-hour lunch is mandatory and always deducted, half and partial days too (9:00–15:00 = 5 h); it can't be shortened to gain hours. | Built on `uat/day2`: `dtrHours` in `lib/time.ts`, unit tested; a day of 1 hour or less is refused. Existing rows recalculated with aike's approval: 1 changed (Gian, 2026-08-31: 8.5 → 7.5 h; his approved total is now 87.5 h). |
| C3 | Should the Admin keep MOA, company and posting access now that OSPGE has it? | Admin keeps it as a backup. |
| C4 | Office spelling: manuscript says "OSPAGE", the system says "OSPGE". | OSPGE. |
| C5 | System name | Placeholder "CCIS Practicum". Must use "practicum". PRISM is the leading candidate. |
| C6 | What the match score means to the E-Practicum authors | Author interview question 7, still open. |
| C8 | Rename `feature/coordinator` to `SYSDEV`? | Undecided. If renamed, change Vercel's production branch (Settings → Environments → Production → Branch Tracking) at the same time. |

## C3. Decided in the coordinator review (aike, 2026-11-20 to 2026-11-24)

| # | Question | Decision |
|---|---|---|
| R1 | Grade on the class grade sheet | Stays free text: the grading scale is unconfirmed (matrix E-2). Admins view and download the sheet but do not encode. |
| R2 | Partner companies for coordinators (concern 3) | Read-only page; OSPGE keeps ownership (exception to the 2026-11-10 decision). |
| R3 | Order of work | One concern at a time, explained in plain words with one decision; built only when aike says so. |

## C2. Decided in the system review (aike, 2026-11-17)

Built on `uat/day2`, not committed. See `docs/changes/2026-11-16-system-review.md`.

| # | Question | Decision |
|---|---|---|
| Q1 | Who a coordinator's "Everyone" / "company supervisors" announcement reaches | Own program only; admin stays school-wide. |
| Q2 | Adviser visit and P/F/C for a student not placed yet | A notice, not a block (A3 still pending). |
| Q3 | Gian's grade "P" encoded before the grade lock | Kept; the lock applies to new saves. |
| Q4 | IRR source notes on the coordinator's student page | Folded behind "Show source". |
| Q5 | MOA on the company form | Read-only with a link; edited on the MOA page only. |

## D. Not ours to decide (institutional, pending)

From `docs/architecture/decision-record-a1-a5.md` and the verification matrix. Don't hard-code these:

- Official practicum stage names and statuses (A3). The app uses broad buckets set by hand.
- Required hours, requirement lists, eligibility rules. These are settings, not rules.
- Grading scale (matrix E-2).
- Whether the 2016 IRR is still current (matrix C-1).
- Real data in production: blocked by decision A5. Dev uses synthetic data only.

## D2. Bugs from the Day 1 retest (2026-11-16)

All fixed on `uat/day2` (2026-11-17, not merged) and retested; see `docs/changes/2026-11-17-uat-day2-fixes.md`.

| # | Bug | Fix |
|---|---|---|
| 1 | Visit proof downloaded instead of opening | Type detected from the file's signature. |
| 2 | Deactivated students still counted as active | Left out in `queryPlacements`; Accounts still lists them. |
| 3 | No favicon (404 on every page) | `app/icon.png` (MCL crest). |
| 4 | "OSPAGE" typo on the host evaluation page | Now "OSPGE". |
| 5 | 08:00 to 17:00 saved as 9 h | Lunch break rule (C7). |

## D3. Bugs from the system review (2026-11-16)

All fixed on `uat/day2` (2026-11-17, not committed) and retested on a production build; details in `docs/status/system-review/findings.md`.

| # | Bug | Fix |
|---|---|---|
| B1 | Coordinator could tick a document step, approving it with no file (unlocked the grade) | Tick only on plain steps; server refuses others |
| B2 | Coordinator announcements reached the whole school | Own program only |
| B3 | A refused form lost what was typed | `KeepDraft` restores it |
| B4–B8 | Orphan proposed companies, no server length cap, bad dates/hours accepted, raw ISO dates, role checked late | Fixed |
| B11 | Coordinators could read every audit-log entry in the school | Own program only, paged |

## E. Things to confirm (not code)

| # | What | How to confirm |
|---|---|---|
| E1 | Vercel deploy of the school design (`fd5dc67`, `9505bf3`) | Open the Vercel dashboard for `mmcl-practicum-system` and check the latest production deploy is `9505bf3` and green. Could not be checked from here. |
| E2 | Retest the features marked "retest" in the features file | Log in as each demo account and save once; the audit log shows the result. |
| E3 | OSPGE saves | Log in as `2099oospge@live.mcl.edu.ph`, save one company, one MOA and one posting. |
