# 2026-12-07 · Package 8 part 2: DUR-24 and DUR-25

Plan: `docs/superpowers/plans/2026-12-07-package-8-part-2.md`.

## What changed
- **DUR-24, a new term skips finished students.** "Finished" = a placement in any term with status Completed (aike, 2026-12-07). Not completed and Withdrawn students still get a new record, so they can retake. The rule is in `lib/term-placements.ts` (no database calls), used by `ensurePlacementsForTerm` and `ensureCurrentPlacement` in `lib/practicum.ts`.
  - **(Claude)** A finished student who signs in during a new term is shown their latest Completed record instead of getting a new one; without this, their first visit would create the record anyway.
  - "Make current" now also says how many finished students were skipped; the audit row records `finished_skipped`.
- **DUR-25, Settings proven:** new e2e `tests/e2e/settings.spec.ts` (synthetic `E2E-SET-*`, deleted after the run). No app code changed for DUR-25.
- Definition: DUR-24 and DUR-25 ✅, scoreboard 55/55 Must. Roadmap: package 8 part 2 open for the 4.7 proofs.

## Checked (2026-12-07)
- `npm run build` OK (after the DUR-24 code), `npx tsc --noEmit` OK, `npm run lint` 0 errors (1 old warning), `npm test` 87/87 (4 new).
- e2e on a production build against `practicum-dev`: `terms.spec.ts` 1/1 (a demo student's placement marked Completed for the run, then put back; the new term gave that student no record, 5 others got one), `settings.spec.ts` 3/3. Afterwards: one current term (the original), 0 rows named `E2E-SET-*` or `E2E-TERM-*` left (audit_log rows stay).

## Not done or not verified
- The proofs in system-definition 4.7 (adviser returns a journal, supervisor rejects a journal and records an absence, OSPGE renews an MOA and closes a posting, admin creates staff accounts, the coordinator's list).
- A finished student working in an old Completed record (time records or uploads after completion) was not tested; nothing blocks it.
- The full e2e suite was not rerun; only the two specs above.
