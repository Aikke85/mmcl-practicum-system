# Adviser, Company Supervisor and OSPGE server checks, 2026-12-11 (PLT-4)

Overnight session, 2026-12-11, under aike's free rein until Fri 06:00. The student and coordinator walks found that many forms limited a field's length or date only in the browser: with the browser checks removed, the server saved 5,000-character texts or answered "2026-02-31" with a database message. These three roles were hand-walked on 2026-12-10 (`2026-12-10-adviser-hand-walk.md`, `2026-12-10-supervisor-hand-walk.md`, `2026-12-10-ospge-hand-walk.md`), but those walks did not remove the browser checks on every text box, so this pass did.

How the gaps were found: by reading each form's `maxLength` and date fields and the matching server action. A box with a browser limit and no server check is a gap. **There was no before-fix browser run**, so the "before" column below is read from the code (the server had no check), not seen in the browser.

How the fixes were checked: a refusal walk on the fixed production build (`next start`, localhost:3000, dev database), `tests/e2e/walkthrough-others.spec.ts` (temporary, untracked). Claude signed in as the adviser (`2099radviser@live.mcl.edu.ph`), the company supervisor (`northpeak@example.com`) and OSPGE (`2099oospge@live.mcl.edu.ph`), and announced each sign-in. Every test text carried "WTOTH"; nothing saved (0 visit reports, 0 time-record notes, 0 companies, 0 postings, 0 MOAs, 0 notices), so the cleanup had nothing to delete.

## Fixes

The limits match each box's own `maxLength`, so nothing a user could type before is now refused. The messages use the same helper as the coordinator's (`tooLongProblem`, `isCalendarDate` in `lib/settings-rules.ts`).

| # | Role and form | Before (server) | After (seen in the walk) |
|---|---|---|---|
| V1 | Adviser, log a visit: date 2026-02-31 | No real-date check; the database refused with its own message | "Enter a real visit date, like 2026-12-01." |
| V2–V4 | Adviser, visit observations, supervisor feedback, company strengths (box limit 4,000) | Any length saved | "Observations must be 4,000 characters or fewer." (same for the other two) |
| V6 | Adviser, P/F/C evaluation notes (2,000) | Any length saved | "Notes must be 2,000 characters or fewer." |
| V8 | Adviser, journal remarks (1,000) | Any length saved | "Remarks must be 1,000 characters or fewer." |
| V9–V10 | Adviser, announcement title (150) and message (2,000) | Any length saved | "Title must be 150 characters or fewer." / "Message must be 2,000 characters or fewer." |
| H1 | Supervisor, mark late or absent: date 2026-02-31 | Database message | "Pick a real date, like 2026-12-01." |
| H2 | Supervisor, attendance note (300) | Any length saved | "The note must be 300 characters or fewer." |
| H4–H5 | Supervisor, announcement title and message | Any length saved | Same messages as the adviser's |
| O1–O3 | OSPGE, company: name 200, industry 120, address 300, city 120, contact person, position 150, email 200, number 40, description 2,000, skill tags 600 | Any length saved | "Company name must be 200 characters or fewer." and so on, per field |
| O5 | OSPGE, MOA signing or expiry date 2026-02-31 | Database message | "Enter real dates, like 2026-12-01." |
| O6–O7 | OSPGE, MOA notes (1,000) and document link (500) | Any length saved | "Notes must be 1,000 …" / "Document link must be 500 …" |
| O8–O9 | OSPGE, posting title (150), description (3,000), skill tags (600) | Any length saved | "Title must be 150 …" / "Description must be 3,000 …" |
| O10 | OSPGE, posting closing date 2026-02-31 | Database message | "Enter a real closing date, like 2026-12-31." |

Already correct, confirmed in the same walk: a visit or attendance mark on another program's or another company's student (forged id) is refused ("That student is not assigned to you." / "That trainee is not assigned to you."); a forged P/F/C result is refused; a competency level of 7 is refused. The supervisor's day and journal review reasons were already limited on the server (`supervisorReviewSchema`, 500).

Not changed on purpose: competency levels on the company and posting forms allow halves (the box steps by 0.5), so 2.5 stays valid.

## Checks

- `npm run build` passed; `npm run lint` 0 errors (warnings: the old `<img>` one and unused helpers in the temporary specs); `npm test` 140/140.
- Refusal walk: 1 passed (2.1 min), every case above refused with the message shown.
- E2E specs for these roles on the same build: 100/100 (below).

Files: `app/faculty/actions.ts`, `app/hte/actions.ts`, `app/companies-actions.ts`.

## Administrator across programs

The coordinator's program checks compare against the **student's** program, not the user's, so they hold for the administrator too. Checked on the same build, signed in as the admin demo account (`2099aadmin@live.mcl.edu.ph`, localhost): on Carlo (BSCS), a BSIT adviser was refused ("That adviser is not in the student's program.") and the BSIT section BSIT-4A was refused ("That section is not in this student's program and term."); Carlo's placement was unchanged in the database.

E2E on this build: the adviser, supervisor and OSPGE specs (acceptance, access, company-feedback, forms, lifecycle, map, ospge, partners, review-proofs, role-gaps, renewal-proofs) 100/100 passed (19.8 min).
