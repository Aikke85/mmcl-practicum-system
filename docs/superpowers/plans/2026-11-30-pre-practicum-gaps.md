# Package 3: pre-practicum gaps (PRE-1, PRE-3, PRE-8)

Approved by aike 2026-11-30 with the defaults below. Roadmap: `2026-11-27-defense-roadmap.md`, package 3.

## Decisions (aike, 2026-11-30, defaults accepted)
- a. The not-accepted list lives on the coordinator's **Endorsements** page.
- b. The student **can open the scan** of their own ticked step (same access as their documents: `canViewPlacement`).
- c. Staff can mark **several students qualified at once** with the Students list checkboxes.
- From system-definition §5: "Qualified" is a mark and a filter only. It blocks nothing (the qualification rule is not confirmed for every program).

## Database (one migration)
- `placement.qualified_at timestamptz`, `placement.qualified_by uuid → users`. Per placement, so each term keeps its own mark.
- `student_hte_preference.answered_at timestamptz`: when the student reported the company's answer (shown on the not-accepted list). Older rows stay null and show "—".
- The optional scan needs no column: the tick row in `student_stage_submission` already has `file_url`, `file_name`, `mime_type`, `size_bytes` and `file_hmac`.
- Applied to `practicum-dev` with the Supabase MCP on 2026-11-30 (version `20261130012844`, the repo file renamed to match).

## PRE-1: qualified mark
- `Placement.qualified_at` / `qualified_by` in `lib/types.ts` and `mapPlacement`.
- Server action `setQualified` (coordinator actions): `placement_id` repeated (one or many), `qualified` = 1 or 0, `back`. Staff scope as `assignSection` (`staffStudentFilter`). Audit `placement.qualified`.
- Student page: a "Qualified" line in the Placement section with "Mark qualified" / "Undo".
- Students list: filter `qualified` = `yes` / `no` in `filterStudentRows` (shared with the CSV), a "Qualified" note under the name, the ticked-students toolbar gains "Mark qualified" and "Undo qualified" (shown even when there are no sections; as built, two actions `markSelectedQualified` / `undoSelectedQualified`, see lessons-learned 2026-11-30), CSV column "Qualified".

## PRE-3: optional scan on ticked steps
- `StepState` gains `scan: { id, name } | null` (the tick row's file).
- Server action `attachStepScan` (plain form with redirect messages, like the adviser's visit proof; built that way instead of useActionState): only a manual step that is ticked; one scan per tick (replace = remove then attach); `readUpload` with the same file types; Encrypt-then-MAC; updates the tick row's file columns. Audit `placement.step_scan`.
- `removeStepScan`: clears the file columns and removes the stored file.
- `toggleStep` untick: deletes the tick row with or without a scan, and removes the stored scan.
- Coordinator checklist: under a ticked manual step, "Attach scan (optional)" or "View scan · Remove". Student view: "View scan" link to `/api/files/<tick id>`.

## PRE-8: not-accepted list
- `reportEndorsementOutcome` also writes `answered_at`.
- Endorsements page: a new "Not accepted by the company" card above the closed requests: student, company, reported date, and what happened next (placed / new request open / nothing yet). Students with nothing yet come first.

## Tests
- Unit (`tests/pre-practicum.test.ts`): the `qualified` filter, and the not-accepted "next step" helper.
- Browser (`tests/e2e/pre-practicum.spec.ts`): qualify Gian, filter, undo; tick a manual step, attach a scan, open it as coordinator and as the student, untick (scan gone); Gian reports "Not accepted" on a test endorsement and appears in the list. `afterAll` restores everything it touched (test endorsements named via a synthetic test company `E2E-PRE-*`). The unit test file is `tests/pre-practicum.test.ts`.

## Done
PRE-1, PRE-3 and PRE-8 "Done means" checks pass in the browser test; build, lint and unit tests pass. Then: change note, `features-by-role.md` rows, scoreboard 36 → 39, roadmap package 3 ✅.
