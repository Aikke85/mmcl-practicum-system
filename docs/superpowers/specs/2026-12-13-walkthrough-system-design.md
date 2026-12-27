# Walkthrough system: design (PLT-4)

**Status:** design, waiting for aike's approval (2026-12-13). Nothing here is built yet.
**Replaces:** the proposal in `docs/defense/walkthrough-framework.md` (untracked draft). Its lessons move into this system; its stage plan is superseded.

## 1. Why

Every function passes its e2e test, yet walking the Student pages with aike told another story: "9 of 24 steps done" next to "7 remaining" (24 − 9 is 15, so the page contradicts itself); the company list stacked above the map instead of beside it; two buttons to the same page; a step that "ticks itself" asking the student to submit. A test proves a function *runs*. It does not prove the function *makes sense to the person using it*, or that what one person sends actually *reaches* the next person.

aike's goal: **a system we can trust.** Trust here does not mean believing a report. It means a method whose every "it works" comes with proof, that is followed the same way every time, and that gets stronger with each use. It is built for this project now and written so the method can be reused on other projects later.

## 2. Goals, non-goals, anti-goals

**Goals**
- One role at a time; inside a role, one function at a time (aike, 2026-12-13).
- Each function is judged through three looks: **first look** (I just landed here: what is in front of me, does it add up?), **the task** (every click from start to done, in the order the real work happens), and **the handoff** (what I send reaches the right person, who can act on it, and I see the result).
- Handoffs are proven for real: sign out, sign in as the receiver, see it arrive, act, sign back in as the sender, see the result.
- Every claim on a walk card says how it is known (seen, read in code, or tested), and what was not checked is written down.
- Each proven handoff becomes an automated test the same day, so a later change can't silently break it.
- Each finding aike catches by hand that a machine could have caught becomes a new sweep check, so the next role's walk is shorter.
- The method itself is project-neutral and can be copied to another project.

**Non-goals**
- Not a hunt for quick fixes on production. Fixes come out of walks, with the walk's evidence.
- Not a replacement for unit and e2e tests; it sits on top of them.
- Not cross-role journeys as the backbone (aike chose per role, per function). Handoffs cover the crossing points.

**Anti-goals (it fails even if it "works" if...)**
- A card says "works" without saying how it was seen.
- A handoff is marked proven from reading the code alone.
- Test notices or test records are left behind for demo users.
- aike's time goes to things a machine could have caught.
- The process gets so heavy that walks stop happening.

## 3. Constraints (already set in this repo)
- Requirement IDs: this is PLT-4 work (CLAUDE.md 1a). A fix found in a walk carries its own requirement ID; one without an ID waits for aike.
- Sign-ins: on a local build Claude signs in to demo accounts itself and says each time which account (CLAUDE.md 16; the seed-file password in `tests/e2e/helpers.ts`, uncommitted). On the live site aike signs in.
- The local build and the live site share one database. Any notice a test sends needs aike's OK and is deleted right after (CLAUDE.md 16).
- Questions to aike: one at a time, developer to client (effect, choices, recommendation).
- Institutional rules stay settings, never hard-coded (CLAUDE.md 6). A walk finding that turns on a school rule is a **Decide**, not a Fix.
- Commit and push only on aike's OK, on `feature/coordinator`.

## 4. Approaches considered
- **A. Written procedure only.** Cheap; trust depends on Claude following it each time; nothing re-checks a handoff after later changes.
- **B. Procedure + a `/walk` command + handoff tests locked in as they are proven.** A little more per function (one test per handoff); later breakage fails a test instead of waiting for aike. **Chosen by aike, 2026-12-13.**
- **C. All scenario tests first, then walk.** Weeks of tests before aike sees a page; repeats the trap of "tests pass, pages don't make sense".

## 5. The design

### 5.1 Files

| File | What it holds | Portable? |
|---|---|---|
| `docs/walkthrough/METHOD.md` | The method: the steps, the three looks, the evidence rule, the trust levels, the card template. No project names. | Yes: copy to another project as is |
| `docs/walkthrough/PROJECT.md` | This project's settings for the method: roles and their demo accounts, how to start a local build, how to sign in, the notice cleanup rule, which checks to run, the sweep command, and the lessons list (moved from the framework draft, section 2). | No: rewritten per project |
| `docs/walkthrough/<role>.md` | One per role: the function list, the trust ledger (5.5) and one walk card per function. The student's existing `docs/defense/2026-12-12-student-verdicts.md` stays as history; `student.md` links to it. | No |
| `.claude/commands/walk.md` | `/walk <role> <function>`: runs one function's walk step by step and fills its card. | Mostly (it reads PROJECT.md for specifics) |
| `tests/e2e/handoffs/<role>.spec.ts` | The locked-in handoff tests, one `test()` per proven handoff. | No |
| `tests/e2e/sweep.spec.ts` | The existing half-built sweep (cut text, overlap, sideways scroll, same-target links, old words, red actions, broken links). It becomes step 2 of a walk. | No |

`/ux-review` stays: `/walk` uses its "be the user" checklist for the first look, so there is one checklist, not two.

### 5.2 A walk, step by step (one function)

0. **Prepare.** Read the role file and the function's code. List the **states** a user can be in (nothing yet, waiting, returned, done, locked, not allowed) and which demo user shows each. A state with no demo user is a **data gap**: raised with aike before any `demo-data --apply`.
1. **First look** (as the user, on a laptop and a phone). Sign in as the demo user and land where a real user lands. Write the user's task in one line, in their words. Then: what is in front of me; is the most important thing first; do the numbers on the page add up with each other; does each control sit beside what it changes; do two parts of the page say different things; does every word mean something to this user.
2. **Machine check.** Run the sweep on this function's pages. Every sweep item is a Fix, a Bug or a marked false alarm.
3. **The task** (as the user). Do the task from start to done. Write the path as clicks. Ask at each step: is this step where I'd expect it, in the order the work really happens? Is there a way back (cancel, reset, undo)? What happens when it goes wrong (a returned document, an empty list, a locked phase)?
4. **The handoff** (only if the function sends something to someone). From the code, list who gets it (notice, list, queue). Compare with who *should* get it (aike's expectation; a mismatch is a finding). Then prove it: act as the sender, sign out, sign in as each receiver, find it the way they would (bell, home, list), act on it, sign back in as the sender and see the result. Delete every test notice and test record, then check none is left.
5. **Developer look.** Does what the screen says match what the code does (a status, a count, who sees what)? Any state from step 0 that couldn't be seen? Any server limit different from the form's? Written as findings, not fixed silently.
6. **Sort and record.** Every finding is **Fix** (wrong, no rule involved), **Decide** (depends on aike or a school rule) or **Bug** (doesn't work), with what the user sees (quoted), why it trips them, and the proposed fix.
7. **aike's verdict.** Claude shows the page and what was found; aike gives **Good / Refine / Delete** in their own words. Decide questions one at a time.
8. **Fix and re-prove.** Build the Fix and Bug items (each bug gets a test). Re-run steps 1 to 4 for what changed. Run build, lint and unit tests.
9. **Lock in.** Each handoff proven in step 4 becomes a test in `tests/e2e/handoffs/<role>.spec.ts`; run it once and record the result. Each hand-caught finding a machine could have caught becomes a sweep check or a unit rule test. Update the trust ledger. Commit (on aike's OK).

### 5.3 The evidence rule
Every line on a card that says something works carries one tag:
- **[Seen]** account, build (local commit or live), laptop/phone, and the screenshot or page-text file;
- **[Code]** file and function (tells what *should* happen; never enough on its own to prove a handoff);
- **[Test]** test name, date run, pass/fail.

Each card ends with **Not checked:** what wasn't verified and why. "Nothing" is allowed only when that is true.

### 5.4 The walk card (template)
```
### <n>. <Function> (<page>)
Task: "<the user's task in their words>"
Files: <the pages, components and actions behind it, for the stale check in 5.5>
States: <state> — <demo user> | ... | gaps: <state with no demo user>
First look: <findings or "nothing found"> [Seen ...]
Machine check: sweep <date>: <n> items → <sorted>
Task path: <click> → <click> → done. <findings>
Handoff: <who should get it> | <who gets it in code> | proven: <sender> → <receiver> saw it at <where>, acted, sender saw <result> [Seen ...]; cleanup: <n> notices deleted, 0 left
Developer look: <findings>
Findings: F/D/B list
Verdict (aike): Good / Refine / Delete — "<aike's words>"
Locked: <handoff test names> [Test ...]; new sweep checks: <names>
Not checked: <...>
Trust: <level>
```

### 5.5 Trust levels (the ledger)
Each role file starts with a table, one row per function, so anyone can see at a glance how far each function can be trusted:

| Level | Means |
|---|---|
| 0 Not walked | — |
| 1 Walked | Steps 1–5 done with evidence; findings recorded |
| 2 Accepted | aike's verdict is Good (after any Refine is built and re-proven) |
| 3 Proven | Every handoff proven by signing in as the receiver (or: no handoff) |
| 4 Locked | Handoff tests pass; sweep clean on its pages |

A function drops back to level 1 when its pages or actions change after it was locked, until steps 1–4 are re-run for the change. (Version 1: Claude checks this by hand at `/walk` start from `git log` on the files listed in the card. A script can come later if the hand check proves slow.)

### 5.6 Handoff tests
- Live in `tests/e2e/handoffs/`, one file per sending role, run with `npm run e2e` on a local build like the rest.
- Each test: signs in as sender, acts, signs in as receiver, asserts it is there and can be acted on, signs back in as sender, asserts the result; then deletes what it made and asserts no test notice is left for any demo user.
- Test data is marked (a fixed prefix in text, e.g. `[walk-test]`) so cleanup can find it even after a crash.

### 5.7 How it grows
- After each role: one short "what this role taught the method" entry in PROJECT.md's lessons; if it changes the method, METHOD.md changes too (on aike's OK).
- The sweep grows only from real findings, never from hypothetical ones (same rule as lessons-learned).

## 6. Decisions still aike's
1. **Standing OK for handoff tests' notices.** CLAUDE.md 16 says a test may send notices to demo users only with aike's OK, deleted right after. Proposal: aike's OK when a handoff test is added covers its later runs, because each run deletes what it sent and fails if anything is left. If yes, CLAUDE.md 16 gets one line saying so.
2. **First use.** Proposal: start with the Student role's handoffs (the Student pages are already walked and accepted, but no handoff was proven by signing in as the receiver: document → coordinator, journal → supervisor and adviser, time record → supervisor, endorsement → coordinator, rating → adviser and coordinator; the receivers are taken from the code in step 4, not from this list). That takes the Student to level 3–4 and tests the method on familiar pages before a new role.

## 7. Left to the builder
- The exact wording of METHOD.md, PROJECT.md and the command, following the steps above.
- Which existing e2e helpers to reuse (`signIn`, `submit`, `db` cleanup in `tests/e2e/helpers.ts`).
- Finishing the half-built sweep only as far as step 2 needs it.
- Moving the framework draft's lessons into PROJECT.md; the draft itself is then deleted on aike's OK (it is untracked, so it has no history).
