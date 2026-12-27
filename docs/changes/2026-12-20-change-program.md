# Change program, and "Upon termination" (2026-12-20)

Requirement: DUR-1 (staff accounts). The agreement wording is part of the DUR-14 pages (PLT-4).

## Change program (administrator only)
The Accounts page has **Change program** on student, coordinator and practicum adviser rows.

- The same record moves to the new program, so past visits, grades and placements still name the person.
- They see the new program's students and no longer the old program's.
- An adviser who still has students this term is not moved: give the students another adviser first.
- A coordinator's students still on practicum pass to a coordinator who stays in the old program
  (left empty if there is none).
- Each move is in the audit log (`account.program_change`).

A moved student (owner, 2026-12-20) gets the new program's checklist, required hours and coordinator,
and their section and adviser are cleared, so assign both again. Approved files stay on record.
A completed or withdrawn practicum is not changed.

## Memorandum of Agreement dates
An active or expired agreement with no expiry date reads **Upon termination** instead of "—".
A pending one reads **Not set**, and a missing signing date reads **Not recorded**. On the agreement
form, leave the expiry date empty for an agreement that lasts until it is terminated.

## Checked
- Unit tests 215/215, lint without errors, build.
- Browser tests: `change-program.spec.ts` 3/3, accounts and staff accounts 4/4, Partner companies,
  company list upload and OSPGE 13/13.
- Not checked: the live site with a Microsoft sign-in.
