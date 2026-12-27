# 2026-12-07 · Role-by-role review: what each role must do

Docs only; no code changed. Sessions 2026-12-02 to 2026-12-07 with aike.

## Why
"Do what the seniors did" was too vague. aike asked for each role's expectations, compared one by one: E-Practicum (thesis sitemap, user hierarchy and test cases, App. L to P) against our features and saved tests.

## What changed
- **`docs/system-definition.md`:**
  - new section 3a, each role's goal, numbered "must be able to" items with requirement IDs, and "must not";
  - section 3 gets the floor decisions from the review (no course records or advancing to a next practicum; only the supervisor approves time records; weekly journal; rating opens once deployed; an expired MOA retires a company; no adviser faculty list; no OSPGE forms page). The Program Chair row now says its tools are split between the coordinator and the Administrator;
  - **7 new Must requirements:** PRE-10, DUR-20 to DUR-25;
  - new 4.7, proofs still missing per role;
  - section 6 gets the new out-of-scope items;
  - scoreboard 49/56 (88%).
- **Roadmap:** package 8 "Role review gaps" (part 1 builds, part 2 fix and prove).
- **`docs/role-scope-draft.md`:** the working draft with the code-level tables per role and the agreed blocks. Its decisions D2 (OSPGE stays out of the SIP report) and D6 (became DUR-24) are settled.

## Checked
Build OK, lint 0 errors (1 old warning), `npm test` 77/77 on 2026-12-07. e2e not run (no code changed). The audit-log usage check for the admin settings failed (Supabase MCP: database password error), so how often they were used is unverified.

## Still open
What "stuck" means for the coordinator; what "finished" means for DUR-24; Program Chairs not yet asked about course records, documents review by advisers and the Program Chair split.
