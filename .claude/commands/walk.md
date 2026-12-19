---
description: Walk one function of one role through the user's eyes, prove its handoffs, record the evidence (PLT-4)
---

Walk one function of one role, the way its real user meets it, and record what was seen with proof. Arguments: the role and the function (number or name from the role's ledger). Arguments: `$ARGUMENTS`

Why this exists (aike, 2026-12-13): every function passed its e2e test, yet walking the Student pages showed pages that did not make sense ("9 of 24 steps done" beside "7 remaining"; the company list above the map instead of beside it). The goal is a system aike can trust: every "it works" has proof, the steps are the same every time, and each walk makes the next one stronger.

## Before you start
- Read `docs/walkthrough/METHOD.md` (the steps, the evidence rule, the card, the trust levels), `docs/walkthrough/PROJECT.md` (accounts, local build, sign-ins, cleanup, checks, lessons) and the role's ledger `docs/walkthrough/<role>.md`. No ledger for the role yet: create one from the role's section of `docs/status/features-by-role.md`, every function at level 0, and show aike the function list before walking.
- **Drop-back check:** if the card has `Walked at:` and `Files:`, run `git log --oneline <walked-at>..HEAD -- <files>`. Any output drops the function to level 1: say which commits changed it.
- Start a local build (PROJECT.md, Local build) unless aike says to use the live site, where aike signs in.
- Say every sign-in out loud: "Signing in as the <role> demo account (<email>)."

## The walk (METHOD.md steps; write each step's part of the card as you finish it)
0. Prepare: read the function's code; list its states and the demo account that shows each; name any data gap and ask aike before changing data.
1. First look, as the user, at laptop and phone width. Write the user's task in their words. Use the questions in METHOD.md step 1 and the "Be the user" checklist in `.claude/commands/ux-review.md` section 3.
2. Machine check: run the sweep on this function's pages (PROJECT.md, Sweep) and sort every item.
3. The task: do it from start to done; write the path as clicks; check order, a way back, and what happens when it goes wrong.
4. The handoff: list the receivers from the code; ask aike who *should* receive it (one question); **ask aike's OK before any action that sends a notice**; then prove it by signing out and in as each receiver and back as the sender; clean up and confirm 0 test notices left (`leftoverNotices`).
5. Developer look: screen versus code, states not seen, server limits versus the form.
6. Sort every finding as Fix / Decide / Bug with what the user sees (quoted), why it trips them, and the fix.
7. aike's verdict: show the page and the findings; ask Good / Refine / Delete; then the Decide questions, one at a time, as developer to client.
8. Fix and re-prove: build Fix and Bug items (each with its requirement ID; each bug with a test); re-run steps 1–4 for what changed; run build, lint and unit tests.
9. Lock in: each handoff proven at step 4 becomes a test in `tests/e2e/handoffs/<sending role>.spec.ts` in the shape PROJECT.md gives, run once with its result recorded; each hand-caught finding a machine could have caught becomes a sweep check or rule test; add a lesson to PROJECT.md if the walk taught one.

## Before writing a trust level
Refuse to write a level, and say what is missing, if:
- any line that says something works has no **[Seen]**, **[Code]** or **[Test]** tag;
- a handoff is marked proven with only a [Code] tag;
- the card has no **Not checked:** line;
- test notices were sent and the leftover count was not checked.

## End
Update the ledger row, then tell aike in a few lines: the level reached, the counts (Fix / Decide / Bug), what was proven, what was not checked. Commit only on aike's OK (`feature/coordinator`, `git branch --show-current` first), one commit per function.
