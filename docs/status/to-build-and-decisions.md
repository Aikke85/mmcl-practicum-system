# Still to build, on hold, and open decisions

Checked 2026-11-16, updated 2026-11-17 (Day 2). When an item is done, move it into [features-by-role.md](features-by-role.md) with its proof.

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
| A8 | Automated end-to-end tests | Team | Only 11 unit tests (encryption and skill match). | Every 🟡 item in the features file is a missing test. |
| A9 | Edit panel inside wide tables on laptops | Staff | Can still need a sideways scroll. | Partly fixed 2026-11-10; full fix is moving the form out of the table. |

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

## E. Things to confirm (not code)

| # | What | How to confirm |
|---|---|---|
| E1 | Vercel deploy of the school design (`fd5dc67`, `9505bf3`) | Open the Vercel dashboard for `mmcl-practicum-system` and check the latest production deploy is `9505bf3` and green. Could not be checked from here. |
| E2 | Retest the features marked "retest" in the features file | Log in as each demo account and save once; the audit log shows the result. |
| E3 | OSPGE saves | Log in as `2099oospge@live.mcl.edu.ph`, save one company, one MOA and one posting. |
