# Walk baseline and catch-up plan (PLT-4), 2026-12-10

Approved by aike 2026-12-10 ("Do it I approve of it"). The Administrator hand walk (`docs/changes/2026-12-10-admin-hand-walk.md`) is the most thorough walk so far and is the baseline every role is brought up to.

## Baseline (what a full walk includes)

1. Every function of the role, the normal path first.
2. Refusals sent to the server with the browser checks removed: blank fields; bad numbers (negative, fractional, very large); forged choices (another program or student, a record that does not exist); duplicates, also in another case; wrong file types and files over the size limit.
3. After each refusal, the database is checked: nothing saved.
4. Each same-page action two or three times in a row (no frozen button).
5. Typed input still there after a refusal.
6. Other roles: sign in as the role the change reaches; pages the role must not open are refused.
7. After the fixes: rebuild, re-run the whole walk, plus the related e2e specs and a unit test for each new rule.
8. Cleanup checked by counts: users, notices, `endorsement_counter` 2026 = 25, current term.
9. A record with every case and the exact message (a re-runnable spec, `tests/e2e/walkthrough-<role>.spec.ts`, untracked).

## Catch-up order

| # | Role | Missing against the baseline | Status |
|---|---|---|---|
| 1 | Student Intern | 2 (profile, skill assessment, endorsements, uploads), 3, 7, 9 | started 2026-12-10 |
| 2 | Practicum Coordinator | 2 (numbers, case duplicates), 7, 9; announcements and Checklist "Send" (notify demo students: aike's OK, cleanup right after) | — |
| 3 | Administrator | the coordinator-style pages used across programs (students, endorsements, grades, announcements, companies as backup) | — |
| 4 | Adviser, Supervisor, OSPGE | 7, 9 (a script-based re-run) | — |

Findings are named per role as before (student: S1, S2…).
