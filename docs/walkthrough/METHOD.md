# The walkthrough method

A way to test a system **through the eyes of the people who use it**, one role at a time and one function at a time, so that "it works" means something you can rely on.

This file is project-neutral: it names no project, role, account or tool. Each project keeps its own settings (accounts, how to run it, how to clean up, which checks to run) in a separate file next to this one.

## Why

Automated tests prove that a function *runs*. They do not prove that the function *makes sense* to the person in front of it, or that what one person sends actually *reaches* the next person. A page can pass every test and still say "9 of 24 done" beside "7 remaining" (24 − 9 is 15, so the page contradicts itself), put a list above the map it belongs beside, or offer two buttons that go to the same place.

**Trust is not belief.** It means a method whose every "it works" comes with proof, that is followed the same way every time, and that gets stronger each time it is used.

## Steps

Walk **one function** of **one role** at a time. Each step writes its part of the walk card (see [The walk card](#card)).

0. **Prepare.** Read the function's code. List the **states** a user can be in (nothing yet, waiting, returned, done, locked, not allowed) and which demo account shows each. A state no demo account is in is a **data gap**: raise it with the owner before changing data.
1. **First look** (as the user, at laptop and phone width). Sign in as the demo account and land where a real user lands. Write the user's task in one line, in their words. Then ask:
   - What is in front of me, and what is it for? Is the most important thing first?
   - Do the numbers on the page agree with each other?
   - Does each control sit beside what it changes? Are things used together placed together?
   - Do two parts of the page say different things (two counts, two buttons to one place)?
   - Does every word mean something to this user (no staff jargon, codes or old names)?
2. **Machine check.** Run the project's automatic page check on this function's pages. Every item it reports is a Fix, a Bug or a marked false alarm.
3. **The task** (as the user). Do the task from start to done and write the path as clicks. At each step: is it where I'd expect it, in the order the real work happens? Is there a way back (cancel, reset, undo)? What happens when it goes wrong (returned, empty, locked, refused)?
4. **The handoff** (only if the function sends something to someone).
   - From the code, list who receives it (a notice, a list, a queue). Compare with who *should* receive it, as the owner expects. A mismatch is a finding.
   - Prove it: act as the sender, **sign out, sign in as each receiver**, find it the way they would, act on it, then sign back in as the sender and see the result.
   - Delete every test notice and test record, then check none is left.
5. **Developer look.** Does what the screen says match what the code does (a status, a count, who sees what)? Any state from step 0 that could not be seen? Any server limit that differs from the form's? Write these as findings; never fix them silently.
6. **Sort and record.** Each finding is one of:
   - **Fix:** wrong, and fixing it changes no rule or responsibility;
   - **Decide:** the right answer depends on the owner or an outside rule;
   - **Bug:** something does not work.
   
   Each has what the user sees (quoted), why it trips them, and the proposed fix.
7. **Owner's verdict.** Show the page and the findings. The owner gives **Good / Refine / Delete** in their own words. Ask the Decide questions one at a time.
8. **Fix and re-prove.** Build the Fix and Bug items (each bug gets a test). Re-run steps 1 to 4 for what changed. Run the project's checks.
9. **Lock in.**
   - Each handoff proven in step 4 becomes an automated test, run once, its result recorded.
   - Each finding the owner caught by hand that a machine could have caught becomes a new automatic check or rule test.
   - Update the trust ledger.

## Evidence

Every line on a card that says something works carries one tag:
- **[Seen]** which account, which build (version or commit), laptop or phone, and the screenshot or page-text file;
- **[Code]** the file and function. This says what *should* happen; it is never enough on its own to prove a handoff;
- **[Test]** the test name, the date it ran, pass or fail.

Every card ends with **Not checked:** what was not verified and why. "Nothing" only when that is true.

## Card

```
### <n>. <Function> (<page>)
Task: "<the user's task in their words>"
Files: <the pages, components and actions behind it, for the drop-back check>
Walked at: <commit>
States: <state> — <demo account> | ... | gaps: <state with no demo account>
First look: <findings or "nothing found"> [Seen ...]
Machine check: <date>: <n> items → <sorted>
Task path: <click> → <click> → done. <findings>
Handoff: should reach <who> | code sends to <who> | proven: <sender> → <receiver> saw it at <where>, acted, sender saw <result> [Seen ...] | cleanup: <n> deleted, 0 left
Developer look: <findings>
Findings: <F1, D1, B1 ...>
Verdict (owner): Good / Refine / Delete — "<owner's words>"
Locked: <test names> [Test ...] | new checks: <names>
Not checked: <...>
Trust: <level>
```

## Trust levels

Each role has a ledger: one row per function, with its level.

| Level | Means |
|---|---|
| 0 Not walked | — |
| 1 Walked | Steps 1–5 done with evidence; findings recorded |
| 2 Accepted | The owner's verdict is Good (any Refine built and re-proven) |
| 3 Proven | Every handoff proven by signing in as the receiver, or the function has no handoff |
| 4 Locked | Handoff tests pass; the automatic check is clean on its pages |

**Drop-back:** when any file in a card's `Files:` line changes after its `Walked at:` commit, the function drops to level 1 until steps 1–4 are re-run for that change. Check this at the start of every walk.

No level is written without the evidence tags and the "Not checked" line.

## Growth

- After each role, write one short "what this role taught the method" entry in the project's lessons. If it changes the method, change this file too, with the owner's OK.
- The automatic check grows only from real findings, never from hypothetical ones.
- A step that keeps finding nothing across roles is a candidate to shorten, not to skip silently: propose it to the owner.
