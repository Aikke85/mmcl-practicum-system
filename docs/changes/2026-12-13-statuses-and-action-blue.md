# Four student statuses, and blue instead of red for actions (2026-12-13)

From the Student walkthrough with aike (function 2 follow-up). Requirement: PLT-4 (UI/UX refinement).

## Statuses (aike chose the names Claude proposed)
Every document step on the student's Home ("Your practicum") and Requirements page uses one of four words:

| Status | Meaning | Colour |
|---|---|---|
| To submit | nothing uploaded yet | navy |
| For review | uploaded, waiting for the coordinator | grey |
| For revision | returned; the coordinator's remark shows under the step | amber |
| Completed | approved | green |

"Waiting for review" and "Returned" are gone on the student pages. Office steps (clearances, the Dean's approval) have no upload, so they show only To submit or Completed. A student "I've handed it in" button was offered and not taken.

## Colour (aike, after a friend's point that red reads as harsh and negative)
Claude proposed three colours from colour theory: A, MCL blue #1F5BB0 (analogous to the navy); B, teal (complement of red); C, gold (split complement). aike chose A.
- New token `action` (#1F5BB0, hover #184A91, soft #E6F1FB) in `tailwind.config.ts`: primary buttons, links, selected states, badges, the active menu marker, avatars, the hours bar.
- Red (`brand`) stays for the logo, error messages and fields, staff-side rejections, the danger buttons (Delete, Withdraw, Remove), Log out and the map pin.
- Amber (`warn`) for things the student must fix: For revision, a journal returned or a day rejected, the unreadable assessment note, MOAs about to expire.
- Contrast: white on action 6.6:1, action on white 6.6:1, on surface 5.9:1, on action-soft 5.8:1; amber on white 5.9:1 (WCAG AA).

## Checks
npm test 147/147, lint 0 errors, build OK; screenshots of the student Home and the coordinator's student page; e2e a11y + forms 156/156 (contrast checked on every page for every role).
