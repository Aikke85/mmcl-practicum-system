# Student Home refined, and the phases run in order (2026-12-12)

From the Student walkthrough with aike, function 2 (Home), verdict Refine. Requirement: PLT-4 (UI/UX refinement); the order rule refines the existing Phase lock setting.

## Decision (aike, 2026-12-12)
"The student may not go to the next phase without finishing all the requirements of the current phase": Pre-practicum, Deployment, Monitoring, Evaluation and completion, in that order. This comes from aike's experience, not a school document (CLAUDE.md section 6), so it applies only while the program's **Phase lock** setting is on (all four programs have it on). With the lock off, nothing changes.

## What changed
| aike's note | Before | After |
|---|---|---|
| (a) numbers don't add up | "Deployment · 9 of 24 steps done" over "7 remaining requirements" | "Phase 2 of 4: Deployment"; the next step counts only this phase's documents |
| (b) two buttons, same page | "Upload documents" and "See all requirements" | one button: "Upload documents", or "See requirements" when nothing can be uploaded |
| (c) "Nothing waiting" | "Nothing waiting" | "No days waiting for approval" / "X h waiting for your supervisor's approval" |
| (d) phases out of order | Deployed with Pre-practicum 3 of 8; Monitoring 2 of 3 | the student is in the first unfinished phase; finished phases say "Done", later ones "Not started" |
| (e) two labels | "Not yet done" (office ticks) and "To submit" (uploads) | "To submit" for both (office ticks are plain text, not a link) |
| (f) "Mark all read" left them | notices stayed on Home | the bell pop-up shows unread notices only; "Mark all read" empties it |
| (g) notices on Home | "From your school" took half of Home | the bell opens a pop-up (student only); "See all updates" opens `/student/updates`; "Your practicum" takes the full width |

## The order is enforced on the server (`lib/phases.ts`)
- Coordinator: setting **Deployed** needs every Pre-practicum step done; **Completed** needs every step before Evaluation. The message names the open steps.
- Coordinator/admin: ticking a step of a later phase is refused ("Finish Pre-practicum first. This step is in Deployment.").
- Student: a later phase's documents stay locked until the earlier phase is finished (before, only unapproved documents locked it; office ticks did not).
- `phaseLocks` in `lib/practicum.ts` is replaced by `stepLocks` in `lib/phases.ts`.

## Demo data fixed (aike's OK, "do either one")
- Gian: Deployed with 5 Pre-practicum items open. He uploaded a synthetic Resume through the real page, the coordinator approved it and ticked the 4 office steps. His Home now shows Phase 2 of 4: Deployment.
- Carlo (BSCS): Deployed without an issued endorsement; status set back to Pending.
- Samuel, Rachel, Vanessa: Completed but their placements had no required hours, so "Required hours completed" could never tick; set to 480 (the value BMMA and BSME use; they have 635 to 675 h).
- Gian's 10 "Your practicum adviser was assigned" notices (test leftovers): 9 deleted, the first kept.
- After: no current-term placement breaks the order; 49 users; endorsement counter 2026 still 25.

## Checks (2026-12-12, production build on localhost:3000)
- `npm test` 147/147 (new: `tests/phases.test.ts`, 6 tests; a phase-scoped case in `tests/next-action.test.ts`); lint 0 errors; build OK.
- `lifecycle.spec.ts` 12/12, reordered the way a real student goes: the coordinator is refused Deployed before Pre-practicum, then pre documents and office ticks, then Deployed; deployment documents and ticks before the evaluation documents. Required hours 8 so one approved day finishes Monitoring.
- Coordinator on Gian (temporary spec, cleaned up): Completed refused with the open steps named; 2 Deployment ticks refused; Pre-practicum ticks allowed.
- a11y, access, coordinator-proofs, forms, pre-practicum, role-gaps, settings: 216/216 (role-gaps DUR-22 now reads the notices on `/student/updates`).
- Student Home, bell pop-up, `/student/updates` and phone width (360 px, no sideways scroll) checked as Gian.

## Open
- Required hours for BSIT and BSCS are blank in Settings, so for students without a per-placement target "Required hours completed" never ticks and the order stops at Monitoring. The value is pending a school source; set it in Settings when known.
- Function 1 (Sign in) is noted Refine; the walkthrough resumes at function 3 (the bell).
