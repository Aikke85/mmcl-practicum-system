# Student walkthrough, functions 8 to 13, and Sign in and Home finished (2026-12-13, PLT-4)

aike walked the student functions 8 to 13 one at a time and gave each a verdict (recorded in `docs/defense/2026-12-12-student-verdicts.md`). All 13 student functions now have aike's verdict.

| # | Function | Verdict | Change |
|---|---|---|---|
| 8 | Requirements | Good | `1a026be`: Bea's synthetic 030B/030C/030D demo forms (`tests/fixtures/forms/`); upload, download, approve and return-with-remark tested end to end |
| 9 | Daily time record | Good | none |
| 10 | Weekly journal | Refine, done | `14eef9a`: a week still in review opens with the text already sent (`components/practicum/JournalForm.tsx`) |
| 11 | Rate your company | Refine, done | `79d704f`: two columns with an answered count, and a printable OVPAA-030K copy at `/forms/030k/[id]` (see `2026-12-13-030k-copy.md`) |
| 12 | FAQ | Good | none (aike kept it as it is) |
| 13 | Phone layout | Good | `e1ba468`: the 030K copy's header stacks on a phone |

Functions 1 and 2, left at Refine from the first pass, are finished (`9b348a1`):
- **Sign in:** aike named the system "MMCL practicum system". The browser tab (`app/layout.tsx`) and the sign-in title (`app/login/page.tsx`) read "MMCL Practicum System"; the "College of Computer and Information Science" line is gone. "CCIS" stays in the page description and file names (not on screen).
- **Home:** the automatic step "Required hours completed" showed "To submit". aike chose "Ongoing, X of Y h": blue, linking to Time & Journal, until the system ticks it (`components/practicum/StudentHome.tsx`). Shown only when the program's required hours are set.

## Checks (2026-12-13)
- `npm run build` OK, `npm run lint` 0 errors (2 old `<img>` warnings), `npm test` 160/160.
- In a local production build as Gian Student (demo): Home shows "Ongoing, 278 of 480 h" linking to `/student/reports`; at 375 px no student page scrolls sideways; the sign-in page returns the new title and heading (fetched; the page was not viewed signed out).
- e2e not run.

## Not verified
- The sign-in page's look with the longer title (it may wrap on the left card).
- The 030K copy printed or saved as PDF; access to it by the adviser and the coordinator (no link on their pages yet).
- Bea's returned 030C re-upload; her 030D is still waiting in Maria Coordinator's queue.
