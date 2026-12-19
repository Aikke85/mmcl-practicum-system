# 2026-12-08: hours texts when a program's required hours are not set (PLT-4, finding F4)

BSIT and BSCS have no required hours in Settings (pending institutional rule, matrix T-1b); they stay unset.
The app showed this badly: "596 / ? hours", and a finished BSIT student saw "Every step is done" next to "23 of 24 steps done".

## What changed (aike's OK: "both")
- `lib/next-action.ts` (new; moved out of `components/practicum/StudentHome.tsx`, which re-exports it): the next action looks for an open step in every stage, not only the current one. When that step is "Required hours are reached" and the program has no required hours, it says "Required hours not set for your program yet" / "Your approved hours keep counting. The step completes once the school sets the required hours." "Every step is done" shows only when no step is open.
- "/ ? hours" became "N hours" when required hours are not set: student dashboard (`StudentHome.tsx`), staff header (`StaffLead.tsx`), and the student's Reports page ("596 hours approved (required hours not set for your program yet)").
- Walkthrough script: POST-1 (step 3.1) is shown with Tricia Soriano (BMMA, 480 h) instead of Rachel (BSIT).

## Verified (this session)
- `npm test`: 107 passed, incl. 4 new in `tests/next-action.test.ts`. `npx tsc --noEmit` clean. `npm run lint`: 0 errors (1 old warning). `npm run build` passed.
- Local production build: Rachel shows "23 of 24 steps done / Required hours not set for your program yet / 635.5 hours"; Gabriel "596 hours" on the dashboard and "596 hours approved (required hours not set for your program yet)" on Reports; the adviser's view of Gabriel "596 hours … Required hours not set"; Tricia "19 of 19 / Every step is done / 635.5 / 480 hours, 100%".

## Not changed
- "Your coordinator will encode your final grade" next to "Final grade: P" (known odd text) still shows for Tricia and is still waiting for aike's wording.
- e2e on the final tree (production build): `lifecycle`, `students-monitoring`, `a11y`, `review-proofs` 169/169 (24.6 min).
