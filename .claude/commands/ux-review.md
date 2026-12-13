---
description: Review a role's pages as that user would, from the screenshot tour, and write a findings list with fixes (PLT-4)
---

Review the pages of one role the way that user would use them, not the way a tester checks them. Arguments: the role (default `student`) and, optionally, which pages. Arguments: `$ARGUMENTS`

Since 2026-12-13 a role's functions are walked one at a time with `/walk` (method: `docs/walkthrough/METHOD.md`); its first look uses section 3 below. This command stays for reviewing a whole role's pages at once from the screenshot tour.

Why this exists (aike, 2026-12-13): requirements were built and tested one by one, so each feature passed, but nobody used each page as a whole. On the student Companies page, the search, the list and the map were three separate tools stacked on top of each other; the title promised a filtered list that wasn't one; the map disagreed with the filters. aike found these by hand, one at a time. This review finds that layer first, so aike's time goes to the decisions only he can make.

## 1. Get the screenshots
The tour is in `tests/e2e/tour.spec.ts` and writes to `tour-shots/<role>/<laptop|phone>/<page>.png` and `.txt` (the page's text). If they are missing or older than the last commit that touched those pages, ask aike to run it in his own terminal (the demo password must never go into the chat, a file or a command Claude runs). Give him the command from the top of `tour.spec.ts` with `TOUR_ROLES` set.

## 2. Look, then read
For each page: open the laptop `.png` and the phone `.png` with the Read tool and look at them. Read the `.txt` for the exact words. Then open the page's source only to confirm what you saw: what a control does, where a list comes from, what a status means. **Do not guess from the code what the page looks like; do not guess from the picture what the code does.** When you can't tell, say so.

## 3. Be the user
Before judging the page, write the user's real task on it in one line, in their words ("I want to find a company near Calamba that gives an allowance"; "I want to send this week's journal"). Then go through the page as that user, top to bottom, and answer:
- **First look.** Do I understand what this page is for within five seconds? Is the most important thing at the top?
- **The task.** Can I finish my task here without leaving, guessing or scrolling back and forth? Where would I get stuck, and what would I do then?
- **Words.** Does every heading say what's under it? Does every button say what happens? Any staff jargon, codes or two words for one thing?
- **Layout.** Does each control sit next to what it changes? Do things used together sit together (like the list beside the map)? Is anything that belongs together split, or anything unrelated crammed together?
- **Agreement.** Do the sections of one page agree (a count, an empty list beside a full map, two buttons to the same place, two searches)?
- **Way back.** Does every filter have a reset? Every form a way to cancel? Every dead end a next step?
- **States.** What do I see when there's nothing yet, when I'm not allowed yet, when something failed or was returned? Does it tell me why and what to do?
- **Phone.** Same task on the phone screenshot: anything cut off, too small to tap, or pushed far down?
- **Rules already set** (CLAUDE.md section 16, the style guide): blue for actions, red only for danger, Cancel and Log out; amber for what a student must fix; server limits equal the form's.

Write down only what a real user would trip on. "Works but looks plain" is not a finding.

## 4. Sort every finding
- **Fix:** clearly wrong, and the fix doesn't change a rule or anyone's responsibilities (wording, layout, order, a missing reset, a misleading heading, sections that disagree). Propose the exact fix.
- **Decide (hold for the end):** the right answer depends on aike, the school or a rule: who may do something, how many times, what a status means, anything in the institutional evidence (CLAUDE.md section 6). Write the question as developer to client: what the user sees now, the choices, the recommendation. **Do not build these** until aike answers, and ask them one at a time, after the fixes.
- **Bug:** something doesn't work. Fix it like any bug, with the cause.

## 5. Write it down
Append a section to the role's verdicts file (`docs/defense/2026-12-12-student-verdicts.md` for the student; a new `docs/defense/<date>-<role>-verdicts.md` for other roles), one block per page:
- the user's task;
- findings, each with: what the user sees (quote the words), why it trips them, the proposed fix, and its sort (Fix / Decide / Bug);
- "Nothing found" when that's the truth.

## 6. Then
Show aike a short summary: the counts per sort and the Fix items in one list. On his go-ahead, build the Fix items (each with its requirement ID; one without an ID needs aike to add it first, CLAUDE.md 1a), run the checks, then ask him to rerun the tour and review the new screenshots before he walks the pages himself. Ask the Decide questions last, one at a time.
