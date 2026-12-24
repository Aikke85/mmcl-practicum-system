# Package 8 part 2: proofs from system-definition 4.7 (2026-12-07)

Tests only: no app code changed. Each test signs in through the real UI on a production build, saves, checks the database, and removes what it made (`audit_log` rows stay: it refuses deletes).

## New and changed tests
| File | Proves | Result |
|---|---|---|
| `tests/e2e/review-proofs.spec.ts` | DUR-8: the supervisor rejects a journal only with a reason; the adviser returns one only with a remark (Acknowledge is not offered before the supervisor approves); the student sees both. DUR-7: absent on a day with no record (0-hour day), absent on a logged day (hours go to 0), late (hours kept), a future day refused. Uses demo student Gian, March 2025 dates. | 3/3 |
| `tests/e2e/renewal-proofs.spec.ts` | DUR-14: the OSPGE renews an expired MOA (a new row), edits a posting and closes it, with the OSPGE account in the audit log. PRE-5: the student does not see the posting while the MOA is expired, finds it by search and by the skill filter after the renewal, and no longer sees it once closed. | 2/2 |
| `tests/e2e/staff-accounts.spec.ts` | DUR-1: the admin creates a coordinator, an OSPGE staff member and an admin; the coordinator creates an adviser for their own program and is not offered staff roles. Each new account signs in to its own portal. | 2/2 |
| `tests/e2e/proposal-proofs.spec.ts` | PRE-6: the student proposes a company not on the list; it is saved without an MOA, typing it again in other letters makes no second company or request, and the coordinator sees it on Endorsements. | 1/1 |
| `tests/e2e/map.spec.ts` | MAP-7: new test "plain map toggle (adviser)" on `/faculty/visits`. | 2/2 with the coordinator's |

After the runs, `practicum-dev` had no E2E-RP, E2E-RN, E2E-PR or e2e.staff rows, no test Auth users, and Gian had no open endorsement requests.

## Still to prove (4.7)
The coordinator's list: section rename, orientation tick, forms Send, HTE feedback and honoraria reports, SIP print.

## Not verified
The full e2e suite was not rerun (last full run 2026-11-30).
