# 2026-12-13: Student walkthrough, functions 3 to 5 (PLT-4, DUR-16, ASM-4, ASM-5, ASM-6)

Live walkthrough with aike, signed in as Gian. Verdicts are in `docs/defense/2026-12-12-student-verdicts.md`.

## Changed
- **Demo data in time order** (`3d97b43`, PLT-3): `scripts/demo-timeline.mjs` (a dry run by default; `--apply` needs today's backup).
  - It rebuilds Gian (mid-training Oct 19 to Jan 15, 480 h), Bea, Elle and Carlo.
  - It renumbers the letters in issue order and removes test announcements.
  - It rebuilds every notice from the records, leaving the last 7 days unread.
  - Later the same day it redated Gian's assessment takes to Aug 3, 10 and 17 (`b98c96a`).
- **Home** (`ea98c02`):
  - The phase line reads Done / Ongoing ("2 of 3 done") / Upcoming.
  - "To submit" is blue and a link only when the student can act; otherwise it's grey.
- **Function 3, Notifications bell:** Good (`aab6e45`).
- **Function 4, Profile** (`48791ee`, `358a7c5`, DUR-16): Good after refinements.
  - Contact details are visible to the student, their coordinator and their adviser only, not the admin.
  - No home address.
  - Side-by-side cards of equal height.
  - Saved details show as text, with Edit, Save and Cancel.
- **Every Cancel is red** (`38e9ab0`), because it stops a change. CLAUDE.md section 16 and the style guide are updated.
- **Function 5, Skill assessment:** Refine.
  - `b98c96a`: levels show as a word and a percentage (no bar), with the top matches beside them, at full width.
  - `b98bdb8`, ASM-5 (new): one take. The coordinator reopens it for one student, with a reason, only for an unforeseen problem. New table `assessment_retake`, applied to `practicum-dev`. The server refuses a second take without an open reopen.
  - `89be173`: only the top three companies carry a label, "Top match 1-3", the same on Skill assessment and Companies. Every other company shows only the reason. "Good fit" and "Partial fit" are removed.
- **ASM-6 (new, not built):** the coordinator manages the skill areas and questions of their program. The levels are set per job posting by the OSPGE or the company supervisor. Plan: `docs/superpowers/plans/2026-12-13-asm6-coordinator-skill-areas.md`, with 4 open questions for aike.

## Checks (2026-12-13, this tree)
- `npm run build`: OK.
- `npm run lint`: 0 errors (1 old `<img>` warning).
- `npm test`: 154/154, including `tests/assessment-rules.test.ts` 4/4 (ASM-5).
- e2e: not run. It needs the demo password in the shell.

## Unverified
- None of the assessment and Companies changes was seen in a browser by Claude.
- No coordinator reopen was tried; it sends Gian a notice, which needs aike's OK.
