# 2026-11-24 · Coordinator dashboard that points to work

Approved by the owner (aike) on 2026-11-24 as concern 4 of the coordinator review ("Build all three").

## Why
- Paper: the coordinator wants a dashboard showing how many students are placed, not placed, "and in which companies".
- Design review (2026-11-17 screenshots): the 4 count cards looked clickable but were not, and the right half of the Status card was mostly empty on desktop.

No new rule is added: status names, the "with a company" and "without a company" definitions are the ones the dashboard already used.

## What changed
- **Count cards are links** (`StatCard` has a new optional `href`; whole card clickable, focus outline):
  - Students this term → `/coordinator/students`
  - With a company → `/coordinator/students?company=with`
  - Documents to review → `/coordinator/requirements`
  - Completed → `/coordinator/students?status=completed`
- **Status names link** to `/coordinator/students?status=<status>`.
- **Placed per company** (new, in the Status card's right column above Type of OJT): each company with its number of placed students, most first; the name opens `/coordinator/students?company=with&q=<company name>`. The search is a text match, so a student whose name contains the company name would also show (none in the demo data).
- **Status card layout:** left column status bars, right column placed per company + type of OJT, so neither half is empty.
- **Students page and its CSV:** new filter `company` = `with` (has a company) or `without` (no company and not withdrawn, the same as the dashboard's "still without a company"). Select "With or without a company" on the page; the CSV download keeps it.
- **Bug fixed on the way:** "Documents to review" counted pending documents with no file, while the Requirements queue it now links to shows only ones with a file. The count now uses the queue's rule (latest version, pending, with a file). The dashboard's submissions query now raises its error instead of silently showing 0.

## Files
- `app/coordinator/page.tsx`
- `components/ui/Card.tsx` (`StatCard` `href`)
- `lib/coordinator.ts` (`StudentFilters.company`)
- `app/coordinator/students/page.tsx`, `app/api/export/students/route.ts`
- `tests/e2e/dashboard.spec.ts` (new)

## Checks run (2026-11-24, on the PC, branch `uat/coordinator-partners`)
- `npx tsc --noEmit`: exit 0. `npm run lint`: 0 errors, 1 pre-existing warning. `npm test`: 34 passed, 0 failed.
- `npm run build`: succeeded.
- Production build, signed in as the demo coordinator: cards 4 / 1 / 1 / 0, and the linked lists show Students (4), Students (1), Documents waiting for review (1), Students (0). Placed per company: NorthPeak Software Solutions, 1 student. `?company=without` shows 3. CSV with `?company=with` has 1 row. No sideways scroll at 375 px.
- `tests/e2e/dashboard.spec.ts`: 5/5. `students-monitoring.spec.ts` + coordinator/OSPGE/admin pages of `a11y.spec.ts` (axe, desktop and phone, includes `/coordinator` and `/coordinator/students`): 34/34.
- Not run: the full e2e suite. Admin view of the dashboard was not checked by hand (same page, all programs).
- First try selected a column `file_path` that does not exist (the column is `file_url`); the count showed 0 against the queue's 1. Caught by comparing the card with its list, fixed before the checks above.
