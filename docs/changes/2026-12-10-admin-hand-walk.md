# Administrator hand walk, 2026-12-10 (PLT-4)

Evening session, 2026-12-10, on aike's go ("continue the admin walkthrough with the testing and fix", then "start it"). Same method as the OSPGE walk (`2026-12-10-ospge-hand-walk.md`): each admin function one at a time, the normal path first and then the refusals (browser checks removed or the form edited, so the server's own check answers), on a production build (`next start`, localhost:3000) against the dev database, which is also the live site's database. Claude signed in as the admin demo account (`2099aadmin@live.mcl.edu.ph`, localhost) and announced it; in step 9 it also signed in once as the walk's own test coordinator (temporary password made by the spec, never printed). The walk ran in the Playwright browser (`tests/e2e/walkthrough-admin.spec.ts`, a temporary spec).

Test data: department and program `WTADM`, term "RETEST Term 2099" (never made current), one checklist item, one adviser form, criteria and a skill assessment named `WTADM…`, and accounts `2099test.walkthrough-admin-…@live.mcl.edu.ph`. Nothing was changed on a demo row. No notices were sent.

## Summary

| # | Function | What was tested | Result | Fix | Re-tested |
|---|---|---|---|---|---|
| 1 | Departments | Add (lower-case code saved upper case), blank code, the same code again, rename twice in a row, change the code onto CAS | Renames settle; duplicates saved: **Ad1** | Ad1 | Yes |
| 2 | Programs | Add, blank name, no department, forged department, hours −5 / 4.5 / 99999999, endorsement limit 0 and −2, the same code in lower case, edit three times (hours cleared shows "hours not set") | Edits work; **Ad2**, **Ad3**, **Ad4** | Ad2–Ad4 | Yes |
| 3 | Terms | Blank name, ends before it starts, add, the same name in another case, the same name, "Make current" with a forged id | Forged Make current refused, current term unchanged; **Ad3**, **Ad5** | Ad3, Ad5 | Yes |
| 4 | Checklist items | Add, blank title, forged phase, forged program, forged "done when" key, order 99999 and 2.5, edit twice | **Ad3**, **Ad6** | Ad3, Ad6 | Yes |
| 5 | Blank forms on an item | .txt, text named .pdf, 4.5 MB, 5 MB, real PDF, replace, download (200 application/pdf), no file, remove | 4.5 MB refused in plain words; 5 MB broke the page: **Ad8** | Ad8 | Yes |
| 6 | Adviser forms | Blank name, forged program, .txt, no file, add, download (200), remove | Works, plain messages | — | Yes |
| 7 | Evaluation criteria | Add hidden, blank text, forged type, sort order 99999, edit twice | **Ad3** | Ad3 | Yes |
| 8 | Skill assessment | No items, a line without a cluster, an unknown cluster, forged program, 3 items, edit to 2, a forged assessment id of another program | Other program untouched; **Ad3**, **Ad7** | Ad3, Ad7 | Yes |
| 9 | Accounts | Coordinator without a program, forged program, short password, forged role, supervisor with a forged company, bad email, create coordinator and OSPGE, the same email in upper case, import of 3 lines (1 created, 2 explained), deactivate, reactivate, reset to a short password, reset, deactivate my own account (forged), sign in as the new coordinator (lands on /coordinator, sees only their program, Settings refused), deactivated sign-in refused | Works; **Ad3** for the forged program and company | Ad3 | Yes |
| 10 | Audit log | Filter by department and by account, page 999 | Every change above is listed with the admin's email; page 999 says "No entries." | — | Yes |
| 11 | Menu | Every admin page (19), Profile, FAQ, Messages, the student, adviser and supervisor portals | All admin pages 200; Messages and the other portals send the admin back with a plain message | — | Yes |

## Findings

| # | What the admin sees | Status |
|---|---|---|
| Ad1 | A second department with the same code was saved, and an existing department could be renamed onto another's code (CAS). The walk put it back to WTADM at once (departments CAS, CCIS, TBD afterwards). | Fixed: `saveDepartment` refuses a code another department uses, ignoring case ("A department with the code … already exists. Edit that one instead."). `lib/settings-rules.ts` `taken`. |
| Ad2 | A second program with the same code was saved. | Fixed the same way in `saveProgram`. |
| Ad3 | The database's own text for: a forged department (program), hours −5 / 4.5 / 99999999, a term that ends before it starts, a forged program (checklist item, skill assessment, account), a forged company (supervisor account), order or sort order 99999 or 2.5. | Fixed with plain messages: "Required hours must be a whole number from 0 to 10000.", "The term must end on or after the day it starts.", "Order must be a whole number from 0 to 9999.", "Choose a program from the list.", "That company no longer exists. Choose another.", and similar (`wholeNumberProblem`, `termDatesProblem`). |
| Ad4 | An endorsement limit of 0 or −2 was saved (students could then request none). | Fixed: a whole number from 1 to 50. |
| Ad5 | A term named like an existing one but in another case ("retest term 2099") was added. | Fixed: refused, ignoring case. |
| Ad6 | A forged "done when" key was saved on a checklist item (the step could then never complete). | Fixed: must be one of the listed keys (`AUTO_KEYS`). |
| Ad7 | Saving with another program's assessment id said "Assessment saved" though nothing changed. | Fixed: "That assessment was not found for this program. Reload the page and try again." |
| Ad8 | A file over 5 MB (the server's request limit; 4.5 MB on Vercel) in any upload form gave "Something went wrong" instead of a message. This is app-wide, not only Settings. | Fixed: `components/ui/FileSizeGuard.tsx`, in the root layout, stops a file over 4 MB as soon as it is chosen, in every upload form, says "… is 5.0 MB. Files must be 4 MB or smaller. Choose a smaller file." and clears the choice. The server's own 4 MB check stays. |

Also changed: the Settings forms keep what was typed, dropdowns included, after a refusal (`KeepDraft`, as on the OSPGE and coordinator forms). Not confirmed as lost on the old build before the change; the re-test shows the code and name kept after each refused program.

Seen, not changed (for aike):
- A bad email gives Supabase's own words ("Unable to validate email address: invalid format"), and the same email again "A user with this email address has already been registered". Both are understandable, so they were left.
- With the size guard, a 4–5 MB file is now stopped in the browser too; the 4.5 MB case no longer reaches the server.

## Checks

- `npm test` 134/134 (new `tests/settings-rules.test.ts`, 5 tests), `npm run lint` 0 errors (1 old warning in `app/endorsement/[id]/page.tsx`), `npm run build` OK, after the fixes.
- Walk re-run on the fixed build: 3/3 parts passed (9.5 min), every finding above answered as in the Status column.
- E2E on the fixed build: `settings`, `terms`, `accounts`, `staff-accounts`, `forms`, `sections`, `role-gaps`, `pre-practicum` 28/28 (7.9 min).

## Cleanup

- The walk spec's own cleanup, then `npm run cleanup-test-data` dry run: 0 everywhere.
- The first cleanup left the test coordinator (and with it the WTADM program and department); deleting it by id worked on the second try. Why the first delete did not go through is not known (the spec ignores delete errors).
- Afterwards: 49 users, no WTADM department or program, no RETEST term, current term AY 2026-2027 Term 1, 0 notices since the walk, `endorsement_counter` 2026 = 25. The audit log keeps the walk's entries (it cannot be edited).
- Temporary scripts deleted; `tests/e2e/walkthrough-admin.spec.ts` stays untracked until aike decides.
