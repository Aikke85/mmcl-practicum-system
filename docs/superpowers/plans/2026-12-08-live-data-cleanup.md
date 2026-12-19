# Plan: clean the test leftovers out of the live data (PLT-4, findings F1 and F2)

Date: 2026-12-08. Requirement: PLT-4 (defense walkthrough), findings F1 and F2 in `docs/defense/demo-walkthrough.md`.
Status: **done 2026-12-08** (aike's OK; blank form: synthetic sample). Result: docs/changes/2026-12-08-test-data-cleanup.md.

The live site and the dev database are the same (`practicum-dev`), so every row below is also on https://mmcl-practicum-system.vercel.app.
The inventory was taken on 2026-12-08 with read-only queries and the dry run of `npm run uat-data`.

## 1. What would be deleted (inventory, 2026-12-08)

| # | What | Where the panel sees it | Rows |
|---|------|-------------------------|------|
| 1 | Accounts **Test New Student** (`2099tnstudent@…`, active), **Retest Student Created / One / Two** (`retest.*@example.com`, inactive) | Coordinator dashboard, students, grade sheet, SIP report | 4 users + 4 student rows + their Supabase Auth accounts |
| 2 | Their placements and what is under them | Requirements review | 4 placements, 8 uploads (files in storage too). No days, journals, visits, grades |
| 3 | Section **RETEST** (current term, BSIT) | Section pickers | 1 (not removed by `uat-data`; added here) |
| 4 | Companies **RETEST Admin Company (synthetic)** and **RETEST OSPGE Company (synthetic)**, each with a pending MOA and a closed posting | Company picker, MOA list, postings | 2 companies, 2 MOAs, 2 postings |
| 5 | Company **Laguna Tech Startup Inc. (test)** and Gian's old letter to it, **END-2026-0003** (not accepted, recipient "Test Recipient") | Company picker, Gian's endorsements | 1 company, 1 endorsement request (not removed by `uat-data`; added here) |
| 6 | Department **RTST "RETEST Department (synthetic)"**, term **RETEST Term 2099** (not current) | Settings, term pickers on SIP, Reports, Ratings | 1 + 1 |
| 7 | Announcements "RETEST announcement to advisers", "RETEST adviser announcement", "RETEST day 2 adviser announcement" | Announcements | 3 |
| 8 | Notifications from the retest (title or body mentions RETEST, or linked to a test placement) | Dashboards, bells | about 34 |
| 9 | Gian's retest rows: journals "RETEST journal A/B", 4 RETEST endorsement requests (incl. END-2026-0006), uploads RETEST-resume-v1/v2, 1 visit "RETEST visit observations" with its proof file | Gian's pages, Visits and Honoraria reports | 2 + 4 + 2 + 1 |
| 10 | Blank form **RETEST-blank-intent-form.pdf** on the Practicum Intent Form | Checklist download (walkthrough step 1.2) | 1 file, 4 columns cleared |

**Kept:** all `audit_log` rows (the history of the retest stays), the 2099demo accounts and their data, the seed demo accounts, Gian's grade P, and one old message row (messages are turned off, so nobody sees it).

**Known side effect:** Gian's Resume goes back to "not uploaded" once RETEST-resume-v1/v2 are gone (it was approved only through the retest). This affects the seed student Gian, not the demo students.

## 2. How

1. `npm run backup` (today's backup; the script refuses without it, like `uat-data` and `demo-data`).
2. A new script `scripts/cleanup-test-data.mjs` (`npm run cleanup-test-data`):
   - **dry run by default**: prints every row of section 1 with counts;
   - `--apply`: deletes them in dependency order (files in storage, then children, then parents), and removes the Auth accounts.
   It copies the delete steps of `uat-data.mjs` section (a), adds rows 3 and 5, and **creates nothing**. (`uat-data --apply` is not used: it would also create 11 UAT accounts.)
3. Put a neutral blank form back on the Practicum Intent Form. Without one, walkthrough step 1.2 has nothing to download and the e2e test `coordinator-proofs.spec.ts` fails ("Need the Practicum Intent Form checklist item with a blank form"). This goes through Settings as the admin, the normal path, so the file is encrypted like any upload. **The file needs aike's decision** (section 4).
4. Run the dry run again: it must show 0 rows everywhere.
5. Check in the browser (local production build): coordinator dashboard, students, SIP report term picker, company picker, Settings departments; no RETEST, Test or Laguna names. Then `npm run e2e -- coordinator-proofs` to show the blank form test still passes.
6. Record it: a note in `docs/changes/`, F1 and F2 marked fixed in the walkthrough findings.

## 3. Risk and how it is limited

- Deletes are permanent; the backup from step 1 is the way back.
- Every delete is limited by exact name, email or id from the inventory, never by a wide pattern alone. The dry run is reviewed before `--apply`.
- The demo data (`2099demo.*`, `demo.*@example.com`) is not touched; `npm run demo-data` can still rebuild it.

## 4. Open: aike's decision

Which file goes on the Practicum Intent Form after the RETEST one is removed?
- (a) A one-page synthetic placeholder named `Practicum-Intent-Form-sample.pdf` that reads "Sample blank form, not the official OVPAA-030A form". It is honest and does not invent the form's content.
- (b) The real blank OVPAA-030A form, if the team has it (it is a blank form, not personal data).
