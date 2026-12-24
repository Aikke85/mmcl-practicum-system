# Package 8 part 2: the coordinator's proofs from system-definition 4.7 (2026-12-07)

The last 4.7 list. One new spec, and one print fix the spec found. Each test signs in as the BSIT demo coordinator through the real UI on a production build, saves, checks the database, and removes what it made (`audit_log` rows stay: it refuses deletes).

## New test: `tests/e2e/coordinator-proofs.spec.ts` (7/7)
| Test | Proves |
|---|---|
| DUR-2 section rename | A synthetic section is renamed on `/coordinator/sections`; renaming it to another section's name in other letters (`bsit-4a`) is refused and nothing changes. |
| PRE-4 orientation tick | "Practicum orientation attended" is unticked and ticked again on Gian's student page (Gian's demo record has it ticked; the test ends as it started). Each save is in `student_stage_submission` and the button shows the state. |
| PRE-9 forms Send | The coordinator sends the Practicum Intent Form to "My student interns" from Checklist and documents. The announcement (audience `form:students`) includes Gian, Gian's notification links to `/api/templates/<id>`, and Gian downloads the form from it (200). |
| DUR-20 adviser form Send | A synthetic adviser form of BSIT is sent to the advisers; Ramon gets the announcement and the `/api/adviser-forms/<id>` link. A BSCS form is not listed, and a forged send of it is refused ("That form belongs to another program."). |
| POST-9 Feedback on HTE | Gian's company has one row; the MOA filter puts it in exactly one of "with" / "without"; the CSV downloads with the company; the table fits a printed landscape page with the menus hidden. |
| POST-9 honoraria | Gian appears in one row with the company, "x of y" visited and a visit status; the CSV downloads; the table fits the printed page. |
| POST-7 SIP print | Gian is on the SIP report, and the table fits the printed page. |

## Fix: the SIP report was cut off when printed (`components/practicum/SipReport.tsx`)
- **Found by:** the POST-7 test. Printed at about 1000 px (landscape A4), the table was 250 px too wide: it keeps a 1200 px minimum width, and the page printed portrait.
- **Fix (print only, the screen view is unchanged):** landscape `@page`, the minimum width and the scroll box turned off in print, narrower cell padding, 10 px text, and long words allowed to break. The same approach as the Reports fix of 2026-11-30 (`db1c517`), plus the word break, which 17 columns need: after the first part it still overflowed by 89 px.
- Measured after the fix: 950 px table in a 950 px box.

## Checks (2026-12-07)
- `npm run build` OK; `npm run lint` 0 errors (1 old warning); `npm test` 87/87.
- e2e on a production build: `coordinator-proofs.spec.ts` 7/7; `a11y.spec.ts` for `/coordinator/export`, `/coordinator/reports` and "report table fits the printed page" all passed.
- `npm run backup` worked before the runs (it failed earlier on 2026-12-07 during a Supabase outage).
- After the runs, `practicum-dev` had no E2E-CP sections, adviser forms, announcements or notifications, and Gian's orientation tick was there as before (its reviewer and time are from this run).

## Not verified
- The full e2e suite was not rerun (last full run 2026-11-30).
- A real printer or the browser's print preview: the test measures the printed layout in the browser engine, not paper.
