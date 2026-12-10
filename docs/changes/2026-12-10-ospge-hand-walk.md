# OSPGE Staff hand walk, 2026-12-10 (PLT-4)

Afternoon session, 2026-12-10, on aike's go ("do the ospge walkthrough with the testing and fixes"). Same method as the supervisor walk (`2026-12-10-supervisor-hand-walk.md`): each OSPGE function one at a time, the normal path first and then the refusals (browser checks removed or the form edited, so the server's own check answers), on a production build (`next start`, localhost:3000) against the dev database, which is also the live site's database. Claude signed in as the OSPGE demo account (`2099oospge@live.mcl.edu.ph`, localhost) and announced it; no other account was used. This walk ran in the Playwright browser, not the desktop browser pane.

Test data: one throwaway company, "Walkthrough OSPGE Company (test)" (added to `scripts/cleanup-test-data.mjs`), its MOAs and its postings. Nothing was changed on a demo company. No notices are sent by these pages.

## Summary

| # | Function | What was tested | Result | Fix | Re-tested |
|---|---|---|---|---|---|
| 1 | MOA overview (home page) | Counts (active, expiring within 60 days, expired, without an MOA), filters, effective "expired" for an active MOA past its date | Works | — | — |
| 2 | Add and edit a company | Normal add (tags de-duplicated), edit twice in a row; blank name, competency level 7, negative slots, latitude 200, latitude without longitude, a second company with the same name, renaming onto another company | Saves and edits settle; four gaps: **O1**, **O2**, **O3** | O1–O3 | Yes |
| 3 | Add, edit and renew an MOA | No company, expiry before signing, active with no dates, pending then active with dates; edit three times in a row; company list shows the newest signed MOA | Works; a refusal lost the chosen company: **O4** | O4 (+ O3 for a forged company) | Yes |
| 4 | Postings | Publish; no title, level 7, negative slots, forged program, forged company, closing date in the past; edit, close and reopen three times in a row | Works, no frozen button; raw database messages (**O3**), company lost after a refusal (**O4**), a past closing date saved as "Open" (**O5**) | O3–O5 | Yes |
| 5 | Company ratings | Current term, filters, print layout at 1000 px (no overflow, menu hidden) | Works, prints cleanly | — | — |
| 6 | Must not | Every coordinator page (students, reports, settings, accounts, grades, endorsements, requirements, checklist, audit, advisers, sections, notices, export, partners), the student, adviser and supervisor portals, Messages; CSV exports; a real student document; adviser forms; blank forms | Every page sends OSPGE back to the MOA page with "Your account can't open that page"; exports 403, the student document 403, adviser forms 403 | — | — |
| 7 | Menu | MOA, Companies, Company ratings, Postings, Profile, FAQ | All 200 | — | — |

## Findings

| # | What the OSPGE sees | Status |
|---|---|---|
| O1 | A second company with the same name was saved (three copies of the test company by the end of the refusal tests). The copies then traded places in the list, so an edit went to whichever was first, and the MOA and posting pickers showed the name three times. | Fixed 2026-12-10: `saveCompany` refuses a name already used by another company, ignoring case and extra spaces ("A company named … already exists. Edit that one instead."); saving a company under its own name still works. `lib/company-rules.ts` `nameTaken`. |
| O2 | Latitude 200, or a latitude with no longitude, was saved: an off-map pin, or no pin with no word why. | Fixed: both numbers or neither, latitude −90 to 90, longitude −180 to 180 (`coordinateProblem`). |
| O3 | Negative slots (company and posting) and a forged company or program (posting) answered with the database's own text ("violates check constraint …", "violates foreign key constraint …"). | Fixed: "Slots must be a whole number, 0 or more.", "That company no longer exists. Choose another." (posting and MOA), "Choose a program from the list." |
| O4 | After a refused MOA or posting, the chosen company (and status, OJT type, program) came back blank; the text fields were kept. | Fixed: the MOA and posting forms keep their dropdowns too (`KeepDraft selects`, as on the coordinator's forms). |
| O5 | A posting with a closing date in the past was saved "Open" with the plain "saved" message, and listed as "Open", although students never see it. | Fixed: the message says students won't see it because the date has passed, and the list shows "Closed: date passed". |

Seen, not changed (for aike):
- An MOA can be saved "Active" with no signing or expiry date; it then never expires. Validity is matrix row H-4 (pending), so no rule was added.
- With two MOAs for one company and neither signed, which one the company list uses is not defined (the newest signed one wins otherwise).
- The MOA page says "A renewal is a new MOA row", while system-definition 3a says the OSPGE renews by changing the expiry date. Both work.
- Companies shows ratings over every term (Bayside 4.58 from 2), Company ratings the chosen term (Bayside 5.00 from 1 in AY 2026-2027 Term 1). Both are right; the panel may ask.

## Checks

- `npm test` 129/129 (new `tests/company-rules.test.ts`, 5 tests), `npm run lint` 0 errors (1 old warning), `npm run build` OK, after the fixes.
- E2E on the fixed build: `ospge`, `renewal-proofs`, `lifecycle`, `company-feedback`, `map` 34/34 (9.9 min; `lifecycle` reported `endorsement_counter` 2026 before = after = 25).

## Cleanup

- `npm run backup` before the walk.
- Two of the three duplicate test companies were deleted by id during the re-test (no MOA, no posting).
- `npm run cleanup-test-data` dry run (1 company, 2 MOAs, 3 postings, all the walk's), then `-- --apply`, then a dry run showing 0. Afterwards: 11 companies and 11 MOAs as before the walk, 0 notices created since the walk started, `endorsement_counter` 2026 = 25, 49 users (the same as the backup taken before the walk; the supervisor walk's record said 50).
- `endorsement_counter` untouched (no letter issued). No files uploaded, no notices sent.
