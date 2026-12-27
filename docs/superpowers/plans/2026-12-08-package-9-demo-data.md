# Package 9: Defense demo data (PLT-3) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fill `practicum-dev` with enough synthetic records that every role's pages show something real at the defense, and prove the app still works on that data.

**Architecture:** A new script `scripts/demo-data.mjs` in the style of `scripts/uat-data.mjs`: dry run by default, `--apply` writes, `--remove` deletes exactly what it wrote. The records are built by a pure function in `scripts/demo-data-plan.mjs` (no database), which the unit tests check. The script reuses the app's own `lib/crypto.ts` (Encrypt-then-MAC) and `lib/time.ts` (`dtrHours`) through Node's type stripping, so files and hours are made exactly as the app makes them.

**Tech Stack:** Node (built-in test runner, `--experimental-strip-types`), `@supabase/supabase-js` with the secret key, Playwright for the e2e run.

**Spec:** `docs/system-definition.md` PLT-3 (added by aike 2026-12-08); roadmap package 9.

## Global Constraints

- Synthetic only (decision A5). Invented names; school emails use the reserved year: `2099demo.<first>@live.mcl.edu.ph`; supervisors `demo.<first>@example.com`. Nothing copied from `docs/evidence/`.
- **Leave the existing seed records alone**: the 5 demo students (Gian, Bea, Carlo, Dana, Elle), their placements, the 5 seed companies and every existing staff account. The e2e suite depends on their state. The new data is added next to them.
- No invented practicum rules (CLAUDE.md §6): `required_hours` comes from the program setting (BMMA, BSME 480; BSIT, BSCS stay null). DTR hours use `dtrHours` (1-hour lunch, decision C7).
- Finished students are consistent with the app's rules: every required document approved before a grade (decision C2), DTR rejections and journal returns carry a reason (decision C1).
- Every row the script creates can be found again by a marker: user emails (`2099demo.%`, `demo.%@example.com`), company names (fixed list in the plan file), the past term's name, section names, storage paths under each demo placement. `--remove` deletes only those.
- Writes to `practicum-dev` (the live site's database) only after `npm run backup` from today and aike's OK. Never during a demo.
- Account password: the existing demo password in `scripts/seed.mjs` (`DEMO_PASSWORD`), so the walkthrough uses one password. Never print it; never write it into new files.
- No new dependencies, no migration.

## Review Focus

1. **Running `--apply` twice** must not duplicate anything: the second run reports "already applied" and writes nothing.
2. **`--remove` after a partial apply** (a run that failed halfway) must still remove what was written, in foreign-key order, and the auth users too.
3. **e2e tests that read the first row or a whole list** (`sections.spec.ts` expects 2 rows in a filtered table; `partners.spec.ts` counts rows; map pins counts) may change result with more data. A failure is fixed in the test's filter or in the app, never by hiding demo data.
4. **Encrypted fields and files** made by the script must open in the app (no "[integrity check failed]"); proven by opening one document and one phone number in the walkthrough.
5. **Dates**: DTRs only on weekdays, inside the placement's start and end dates, none after today (2026-12-08 Manila); journals one per week on its Monday.

---

## Data set (decided here, built in Task 1)

| What | How many | Detail |
|---|---|---|
| Staff | 2 coordinators, 3 advisers | Coordinators for BSCS and BMMA (BSIT already has Maria). Advisers: 1 more BSIT, 1 BMMA, 1 BSME; `max_load` 8. |
| Companies | 6 new, with map pins | Cities around Laguna and Cavite (lat/lng real city centres, invented company names). MOAs: 4 active, 1 expiring within 30 days, 1 expired. One supervisor account per company except the expired one. |
| Postings | 6 | 4 open (different programs and OJT types), 2 closed. |
| Sections | 1 new | `BSCS-4B`; the others reuse existing `BSIT-4A`, `BSIT-4B`, `BSCS-4A`, `BMMA-4B`; new `BSME-4A`. |
| Students | 22 new | Spread over BSIT (9), BSCS (6), BMMA (4), BSME (3), and over the 6 new and 3 seed companies, so at least 3 companies have students under 2 different advisers (map split colors). |
| Pre-practicum | 6 | 2 not qualified, 1 qualified with no request, 1 endorsement requested, 1 issued and waiting, 1 not accepted (company's answer recorded). |
| During | 11 | Deployed since Aug or Sep 2026: weekday DTRs to 2026-12-04 (most approved, some pending, 1 rejected with a reason, a few late or absent), weekly journals (acknowledged, submitted, 1 returned with remarks), 1 or 2 adviser visits each, acceptance documents approved, 3 with the skill assessment taken. |
| Finished | 5 | Status `completed`: hours at or above the program target (or 486 h logged where the program has none, shown without a target), every required document approved with a demo PDF, supervisor performance evaluation, student host evaluation (one company gets a rating with "would not recommend" low and a visit with `endorse_next_batch: no`), adviser P/F/C, presentation score, final grade. |
| Past term | 1 term, 3 records | `AY 2025-2026 Term 3` (not current) with 3 completed placements of 3 extra students who have no current-term record (DUR-24 history). |
| Announcements | 3 | One each from the BSCS coordinator, a new adviser, a new supervisor. |

---

### Task 1: The data plan, tested

**Files:**
- Create: `scripts/demo-data-plan.mjs`
- Test: `tests/demo-data.test.ts`

**Interfaces:**
- Produces: `export function buildDemoPlan(today: string /* YYYY-MM-DD, Manila */): DemoPlan` where `DemoPlan = { term, sections, staff, companies, postings, students, announcements }`. Each student: `{ email, name, program, studentNumber, section, stage: "pre" | "during" | "finished" | "past", placement: {...fields}, dtr: [{date, time_in, time_out, status, attendance, review_reason?}], journals: [...], visits: [...], documents: "all" | "deployment" | "none", evaluations?, grade? }`. Plain data only; no IDs (the script resolves them).
- Produces: `export const DEMO_MARKERS = { userEmail: /^2099demo\.|^demo\..+@example\.com$/, companyNames: string[], pastTermName: "AY 2025-2026 Term 3" }`.

- [ ] **Step 1: Write the failing tests** in `tests/demo-data.test.ts`, importing `buildDemoPlan` and `DEMO_MARKERS` from `../scripts/demo-data-plan.mjs` and `dtrHours` from `../lib/time.ts`:
  - `stage counts`: 6 pre, 11 during, 5 finished, 3 past; 22 current-term students.
  - `every email is synthetic`: each staff and student email matches `DEMO_MARKERS.userEmail`; student numbers unique and start with `2099-`.
  - `dtr dates`: every DTR date is Monday to Friday, `>= placement.start_date`, `<= min(placement.end_date, today)`; no date twice for one student.
  - `dtr hours follow the lunch rule`: for each DTR, `hours === dtrHours(time_in, time_out)`.
  - `rejections have reasons`: every DTR with `status: "rejected"` and journal with `status: "returned"` has a non-empty reason.
  - `finished students are complete`: approved hours `>= program required hours` when the program has one; `documents === "all"`; has evaluations and a grade.
  - `map split colors`: at least 3 companies have current-term students under 2 or more advisers.
  - `same input, same plan`: `buildDemoPlan("2026-12-08")` deep-equals a second call (no `Math.random`, no `Date.now`).

- [ ] **Step 2: Run** `node --experimental-strip-types --test tests/demo-data.test.ts`. Expected: FAIL, module not found.

- [ ] **Step 3: Implement `buildDemoPlan` and `DEMO_MARKERS`** in `scripts/demo-data-plan.mjs` from the Data set table above. Deterministic variation from the student's index (for example every 7th day late, every 13th pending). Hours from `dtrHours` imported from `../lib/time.ts`.

- [ ] **Step 4: Run** the test file, then `npm test`. Expected: all pass (87 + the new ones).

### Task 2: Apply, dry run and remove

**Files:**
- Create: `scripts/demo-data.mjs`
- Modify: `package.json` (add `"demo-data": "node --experimental-strip-types --env-file=.env.local scripts/demo-data.mjs"`)

**Interfaces:**
- Consumes: `buildDemoPlan`, `DEMO_MARKERS` (Task 1); `encryptBytes`, `sealText` from `lib/crypto.ts`; `DEMO_PASSWORD` value from `scripts/seed.mjs` (export it from there rather than copying it).
- Produces: `npm run demo-data` (dry run: prints what exists and what would be created, changes nothing), `npm run demo-data -- --apply`, `npm run demo-data -- --remove`.

- [ ] **Step 1: Dry run** prints, per table, how many demo rows exist now (by marker) and how many the plan would add. Run it. Expected: "0 existing" everywhere, and the plan's counts.
- [ ] **Step 2: `--apply`** refuses unless today's backup folder exists (same check as `uat-data.mjs`) and refuses with "already applied" if any `2099demo.` user exists. Creates in order: past term, sections, staff, companies, MOAs, postings, supervisors, students, placements, preferences, DTRs, journals, visits, submissions (a one-page "Synthetic demo document" PDF, encrypted with `encryptBytes`, uploaded to `documents/<placement_id>/<uuid>.bin`, `file_hmac` stored), evaluations, grades, assessment results (`sealText` of `{scores, answers, takenAt}`), announcements. Stops at the first error and says what to run (`--remove`).
- [ ] **Step 3: `--remove`** finds rows by the markers only and deletes child rows first (submissions and their storage files, grades, evaluations, journals, DTRs, visits, preferences, placements, role rows, users, auth users), then the demo companies, sections and past term when nothing else uses them. Works after a partial apply.
- [ ] **Step 4: Type check and lint:** `npx tsc --noEmit`, `npm run lint`. Expected: 0 errors.

### Task 3: Populate the live database (aike's OK first)

- [ ] **Step 1:** `npm run backup`. Expected: today's folder written.
- [ ] **Step 2: ⏸ Ask aike** before writing to `practicum-dev`.
- [ ] **Step 3:** `npm run demo-data -- --apply`, then `npm run demo-data -- --apply` again. Expected: the second run says "already applied" and the SQL counts did not change.
- [ ] **Step 4:** `npm run demo-data -- --remove`, check with SQL that no `2099demo.` user, demo company or past term is left and the seed records are unchanged; then `--apply` again. (This proves "can be removed" from PLT-3's Done means.)

### Task 4: Prove the app on the populated data

- [ ] **Step 1:** Port 3000 free (`Get-NetTCPConnection -LocalPort 3000 -State Listen`), `npm run build`, `npm start` in the background.
- [ ] **Step 2: Full e2e suite** in the background (~46 min; `E2E_PASSWORD` set for that one command only). Expected: 300/300. Each failure: find out if the demo data or a real bug caused it; fix the test's filter or the app; rerun that spec.
- [ ] **Step 3: Walkthrough**, in the browser pane, signed in as one demo account per role (admin, coordinator, OSPGE, adviser, supervisor, a during student, a finished student): open every menu page and note whether it shows data. Also: open one demo document (decrypts), see a split-color pin and the legend on the map, the company ratings with the "no" mark, the dashboard's placed-per-company list, the SIP report, the grade sheet, and the print preview of the SIP report. The finished student opening their Completed record closes the trap in the handoff (section 5).
- [ ] **Step 4:** After the e2e run, check no `E2E`/`UAT-TEST` rows are left (as in `docs/changes/2026-12-08-full-e2e-run.md`) and the demo counts are unchanged.

### Task 5: Close the package

- [ ] **Step 1:** PLT-3 ✅ in `docs/system-definition.md` with the date and proof (test names, counts, walkthrough); scoreboard 56/56; roadmap package 9 ✅.
- [ ] **Step 2:** `docs/changes/2026-12-XX-demo-data.md`: what was added, how to remove and reapply, what stayed unverified. `docs/status/system-facts.md`: the demo accounts' email pattern (never the password) and the `demo-data` script. `features-by-role.md` rows that the walkthrough newly proved.
- [ ] **Step 3:** `npm run build`, `npm run lint`, `npm test`; then `/handoff`, commit and push on aike's OK.
