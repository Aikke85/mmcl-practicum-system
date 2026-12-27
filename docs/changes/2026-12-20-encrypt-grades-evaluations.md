# Grades and evaluations stored encrypted (2026-12-20)

**Status (2026-12-20):** the four new columns are on `practicum-dev` (migration `20261220141130`, after a backup) and the code is pushed. Existing rows are not converted yet.

Requirement: extends SEC-1 (Encrypt-then-MAC, manuscript objective 4). SEC-1's text is unchanged until aike agrees.
Plan and rollout order: `docs/superpowers/plans/2026-12-20-encrypt-grades-evaluations.md`.

- **Encrypted:** the final grade and its notes, the presentation score and comments, the adviser's P/F/C and notes, and the supervisor's ratings, average and remarks.
- **Tied to the student:** each value opens only for its own placement and column. An edited value, or one copied from another student, shows "Integrity check failed", and saving over it is refused.
- **Audit log:** new entries keep the old and new values encrypted; the Audit log page opens them.
- **Notifications:** they say a grade or evaluation was submitted, without the result.
- **Emptied evaluation:** a supervisor evaluation whose result was removed from the database also shows "Integrity check failed" and is left out of averages, instead of counting as 0.00.
- **Existing rows:** still read from the old columns until `npm run encrypt-evaluations -- --apply` converts them.
- **Not covered:** older audit entries, notifications and backups keep their readable values. The plan lists the other limits.

## Checked
- Unit tests 224/224 (9 of them in `sealed.test.ts`), lint without errors, build.
- Conversion dry run on the database: 8 final grades, 8 presentation scores, 8 adviser results and 8 supervisor evaluations to convert.
- Not checked: browser tests, and saving a grade on the live site.
