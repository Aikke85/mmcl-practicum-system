# Walkthrough system (PLT-4), 2026-12-13

**Why (aike):** every function passed its e2e test, yet walking the Student pages showed pages that didn't make sense to a user. aike asked for a system to trust: every "it works" with proof, the same steps every time, stronger with each use, and reusable beyond this project.

**What was built** (design `docs/superpowers/specs/2026-12-13-walkthrough-system-design.md`, plan `docs/superpowers/plans/2026-12-13-walkthrough-system.md`, approach B chosen by aike):
- `docs/walkthrough/METHOD.md`: the project-neutral method: steps 0–9 (first look, machine check, task, handoff proven by signing in as the receiver, developer look, sort, verdict, fix, lock in), the evidence tags [Seen]/[Code]/[Test] with a "Not checked" line, the walk card, trust levels 0–4 with drop-back.
- `docs/walkthrough/PROJECT.md`: this project's accounts, local build, sign-ins, cleanup, checks, sweep command and lessons (moved from the deleted draft `docs/defense/walkthrough-framework.md`, on aike's OK).
- `docs/walkthrough/student.md`: the Student ledger; all 13 functions at level 2, five handoff cards started with today's receivers read from the code.
- `.claude/commands/walk.md`: `/walk <role> <function>`; `ux-review.md` points to it.
- `tests/e2e/handoffs/handoff.ts` and `helpers.spec.ts`: `startHandoff`, `demoUserIds`, `actAs`, `deleteTestNotices`, `leftoverNotices`; `envValue` exported from `tests/e2e/helpers.ts`.
- `tests/e2e/sweep.spec.ts`: `SWEEP_PAGES` to check one function's pages; a filter naming no page skips.
- CLAUDE.md: section 0 points to `/walk`; section 16 records aike's decision that the OK for a handoff test covers its later runs.

**aike's decisions:** approach B; the handoff-test OK covers later runs; first use is proving the Student handoffs.

**Verified (this session, local `next start` already running on port 3000):** `helpers.spec.ts` 1 passed (signed in as the student and coordinator demo accounts; nothing sent; 0 notices); sweep with `SWEEP_PAGES=/student/companies` visited only that page at both widths, 0 findings; `SWEEP_PAGES=" , "` skipped; `npm test` 160/160; lint 0 errors (2 old warnings); `npx tsc --noEmit` only the two known errors in `tests/demo-data.test.ts`.

**Not verified:** `npm run build` (another session's server was using `.next`; no app code changed). No real handoff test exists yet: the first comes from walking the Student functions. The review of this work was Claude's own, not a fresh reviewer.

**Found while building (for the Student walk, not changed):** the weekly journal notifies the adviser only when the placement has no supervisor; a saved time record sends no notice; the host-evaluation notice has no link.
