# 2026-11-30 · Prove the unproven (DUR-1, DUR-2 terms, DUR-5, DUR-14)

Roadmap package 6 of `docs/superpowers/plans/2026-11-27-defense-roadmap.md`. Plan: `docs/superpowers/plans/2026-11-30-prove-the-unproven.md`.

## Why
Four Must requirements were built but never proven by a saved test, so the scoreboard counted them as partly done.

## What changed
Tests only. No product code, no migration.
- `tests/e2e/accounts.spec.ts` (DUR-1): the coordinator pastes three CSV lines. One has no section, one names an existing section and one names a section that does not exist. The first two are created, the third is refused and named in the message. Re-importing the first two skips both. A hand password reset: afterwards the new password signs in and the old one is refused.
- `tests/e2e/terms.spec.ts` (DUR-2 terms): the admin adds a term, makes it current (students get a record in it) and switches back.
- `tests/e2e/acceptance.spec.ts` (DUR-5): the supervisor confirms Gian's acceptance; the `/hte` row shows "Confirmed" and the coordinator's student page shows the date.
- `tests/e2e/ospge.spec.ts` (DUR-14): signed in as OSPGE, an MOA and a posting are saved; the audit log names the OSPGE account for both.
- Each spec cleans up in `afterAll`. For terms, `afterAll` makes the original term current again before it deletes anything.
- Docs: DUR-1, DUR-2, DUR-5 and DUR-14 are marked ✅ in `system-definition.md`, the scoreboard is now 47/49 Must, roadmap package 6 is ✅, and the rows in `features-by-role.md` are updated.

## Verified (2026-11-30, production build)
- The 4 new specs: 5/5 (`accounts` 2/2 after a fix to the test's own sign-in check: Next.js's empty route announcer also has role="alert").
- `lifecycle.spec.ts` and `access.spec.ts`: 54/54. `npm test` 77/77, `npm run lint` 0 errors (1 old warning), `npx tsc --noEmit` and `npm run build` OK.
- Database cleanup checked afterwards on `practicum-dev`: exactly one current term (AY 2026-2027 Term 1), no E2E terms, users, auth users, sections, companies or postings left, and Gian's original acceptance date is back.

## Not done / unverified
- The terms test switches the current term on the shared dev database for about 15 seconds. If the live Vercel site uses the same database, its users would see the synthetic term during that time.
- `a11y.spec.ts` and the full suite in one run were not run. Package 7 covers them.
