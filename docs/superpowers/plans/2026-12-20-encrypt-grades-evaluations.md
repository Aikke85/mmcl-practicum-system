# Encrypt grades and evaluations

**Status (2026-12-20):** approved. Code written and checked locally (tasks 1 to 7). Committed, not deployed; the database has not been changed. Browser tests have not been run: they need migration 1.
**Requirement:** extends SEC-1 (Encrypt-then-MAC on files and sensitive fields; manuscript objective 4). Changing SEC-1's text needs aike's OK.

**Goal:** someone who can read the database sees no grade or evaluation result, and a value that was edited, or copied from another student, is refused.

## What gets encrypted

Each group becomes one encrypted JSON value in a new text column.

| New column | Replaces | Written by |
|---|---|---|
| `final_grade.grade_enc` | `letter_grade`, `notes` | `applyGrade` (`app/coordinator/actions.ts`) |
| `placement.presentation_enc` | `presentation_score`, `presentation_comments` | `encodeGrade` (same file) |
| `placement.adviser_eval_enc` | `adviser_eval`, `adviser_eval_notes` | `submitAdviserEvaluation` (`app/faculty/actions.ts`) |
| `performance_evaluation.result_enc` | `ratings`, `score`, `remarks` | `submitPerformanceEvaluation` (`app/hte/actions.ts`) |

Dates, IDs and statuses stay readable.

**Not in this package:** visit notes, journals, attendance notes, the student's evaluation of the company (`hte_evaluation`), and contact details, which are already encrypted.

## Design

1. **Tie each value to its record.** Today's HMAC covers only the IV and ciphertext, so a valid grade copied to another student's row would pass. Add `sealFor(context, text)` and `openFor(context, token)` to `lib/crypto.ts`. The context is the column and placement ID, for example `final_grade.grade_enc:<placement_id>`, and it is included in the HMAC. The new tokens start with `etm2`. Existing `etm1` values and files keep working.
2. **Decrypt in one place.** Reads already go through `mapPlacement` and `mapPerformance` in `lib/db.ts`. They will decrypt and return the same fields as now, so pages, CSV exports and reports should need little change.
3. **A failed check is never shown as "no grade".** The record is marked as failed, pages show "Integrity check failed", and saving over it is refused. Otherwise a tampered grade would look empty and could be overwritten unnoticed. One bad record must not break a whole list.
4. **Keep the database's range checks in code.** The database cannot check encrypted values. The actions already check scores 0 to 100, ratings 1 to 5 and P/F/C; unit tests will cover the same limits.

## Other places that store the results

| Place | Today | Change |
|---|---|---|
| Audit log | Saves the final grade, previous grade, presentation score, P/F/C result and supervisor average | Keep the old and new values, but encrypted. The Audit log page opens them for the staff who could already see them |
| Notifications | Titles or text include the grade, P/F/C result or average | Say that it was submitted or encoded, with the link to view it |

**Changed from the draft:** the draft removed the values from the audit log. Keeping them encrypted means a grade change can still be investigated.

**Old entries:** the audit log rejects updates and deletes, so its old rows keep their values. Old notifications and earlier backups keep theirs too. This plan leaves them alone because project data must be synthetic (decision A5). Before any real student data is used, start from a clean database.

## Rollout

The live site and development share one database, so the order matters.

1. **Build and test** locally, with `etm2` tokens and reads that accept both old and new columns.
2. **Back up** with `npm run backup`. Confirm that the encryption keys are stored safely: without them, the grades cannot be recovered.
3. **Migration 1:** add the four empty columns. The current live site is unaffected.
4. **Push** the new code, which deploys it. New saves write only the encrypted column and clear the old ones.
5. **Convert existing rows** with a new script, `scripts/encrypt-evaluations.mjs`. It is a dry run by default; `--apply` needs that day's backup. It decrypts and compares each value before clearing the old one, and is safe to run twice.
6. **Migration 2 and a small code change, soon after:** drop the old columns, and stop reading them. Until then, someone with database write access could empty an encrypted value and put a plain one in its place, and it would be accepted.

Do not run the old code after step 4: it would show encrypted grades as missing. Undoing the release after that point means decrypting the rows back first.

Steps 3 to 6 change the live site or its database. Each needs aike's OK at that time.

## Tasks

1. `lib/crypto.ts`: `sealFor` and `openFor`. Tests: round trip, edited value, value from another placement, value from another column, old `etm1` values.
2. Migration 1 and its rollback file.
3. `lib/db.ts` and `lib/types.ts`: decrypt on read, with the failed-check state.
4. The four save actions, plus the audit and notification wording.
5. Pages, reports and CSV exports: show the failed-check state.
6. The conversion script.
7. Scripts and tests that use the old columns directly: `demo-data`, `demo-timeline`, `uat-data`, `grade-sheet.spec.ts`, `company-feedback.spec.ts`, `handoffs/adviser.spec.ts`.
8. Change note, SEC-1 and status docs.

## Done means

- The four columns hold only `etm2` tokens, and the old columns are empty.
- Changing one character of a stored grade, or copying another student's, shows "Integrity check failed", and the grade cannot be overwritten.
- Each role sees the same grades and evaluations as before, including in the CSV exports.
- A new grade or evaluation leaves no readable result in the `audit_log` table, and none in notifications.
- `npm test`, `npm run lint`, `npm run build` and the related browser tests pass.

## Limits to state in the paper

- This protects against someone who reads or edits the database. It does not protect against someone who has the server's keys.
- Deleting a grade, or emptying its encrypted value, looks like "no grade" (an emptied supervisor evaluation shows "Integrity check failed"). The audit log still shows that one was saved.
- Restoring an **older** encrypted grade of the **same** student would still pass the check.
- Names, emails and student numbers stay readable. They are protected by role checks, row-level security and HTTPS.
