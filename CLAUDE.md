# CLAUDE.md — practicum-system

This file contains the project-specific instructions for developing and maintaining this repository. Its purpose is to preserve the project's architecture decisions, the boundaries of the institutional evidence, the approval requirements, and development safety. It is self-contained: everything needed to work safely in this repository is stated here.

## 0. Start here (new session)
Type `/startup` at the start of every session: it runs the steps below and reports in about 12 lines. By hand:
0. Run `git fetch --prune` first (the SessionStart hook `.claude/hooks/github-state.sh` does this and prints the GitHub branches at startup; if its output is missing, run it yourself). The handoff and status docs are snapshots; GitHub is the current state. Follow section 0 of `docs/practicumsystem-handoff.md` to compare them, and if they disagree, say what differs before doing anything else.
1. Read `docs/status/README.md`. Note its "Last checked" date; anything newer is in `docs/changes/` and `git log`. Open the files it links (`features-by-role.md`, `to-build-and-decisions.md`, `system-facts.md`) only when the task needs them.
2. Read `docs/system-definition.md` sections 1 (goal) and 5 (scoreboard), and the package table in `docs/superpowers/plans/2026-11-27-defense-roadmap.md`. The first package not marked ✅ is the default next work. Open section 4 only for the requirement IDs the task touches (see section 1a below).
3. If `docs/practicumsystem-handoff.md` exists, read it: it describes the task in progress from the previous session.
4. Run `git status` and `git branch --show-current` before editing; the repo is worked on from two machines (see `system-facts.md`), and other sessions may share this folder (see `docs/lessons-learned.md`).
5. End every session with `/handoff` (`.claude/commands/handoff.md`): checks, requirement status, handoff rewrite, commit and push on the owner's OK. One roadmap package, feature or concern per session; run it when the context feels heavy, not after it degrades.
- `/startup` is a user-level command (`~/.claude/commands/startup.md`) so it works even when a session opens outside this folder. The repo keeps the master copy in `.claude/user-commands/startup.md`; after changing it, copy it to `~/.claude/commands/` on each machine (the laptop needs the copy once).
- Walking a role or function: `/walk <role> <function>`; the method is `docs/walkthrough/METHOD.md`.

## 1. Project purpose
Practicum Management System: a web app for managing student practicum (internship) placements and supervision. Six roles (names follow the seniors' E-Practicum, decided by the owner 2026-11-10; role keys in code are unchanged):
- **Student Intern** (`student`): progress tracker, skill assessment, company recommendations, endorsement requests, document uploads, daily time record, weekly journal, host evaluation. (One-to-one Messages are turned off by `MESSAGING_ENABLED` in `lib/constants.ts`: the E-Practicum authors confirmed announcements only; see docs/changes/2026-11-11-messages-removed.md.)
- **Practicum Adviser** (`faculty`): assigned students, journal review, visit logs, P/F/C evaluation, announcements to advisees.
- **Practicum Coordinator** (`coordinator`): students of their program, endorsements, document review, adviser assignment, accounts, reports, a read-only Checklist and documents page (download and send blank forms), final grades. No companies, postings, MOA or Settings pages (owner decisions 2026-11-10: companies belong to the OSPGE; settings are the school's mandate, changed only by the admin).
- **OSPGE Staff** (`ospge`): the Office for Strategic Partnerships and Global Engagement (formerly OEP): partner companies, MOAs and internship postings, for every program. Uses the coordinator portal shell (`requirePortalStaff`) but only those pages (`requireCompanyStaff`, `requireMoaStaff` in `lib/auth.ts`).
- **Administrator** (`admin`): everything the coordinator has, for every program, plus Settings (departments, programs, terms, checklist and blank forms, evaluation criteria, skill assessment) and staff accounts; keeps companies, postings and MOA access as a backup.
- **Company Supervisor** (`hte`): trainees, time record and journal review, attendance, performance evaluation.

The project owner has set the target scope to the **whole school**, not only CCIS. "CCIS" in file names and UI text is legacy naming. Do not rename it unless asked.

## 1a. End goal and scope (owner, 2026-11-27)
- **What we build and when it is done:** `docs/system-definition.md`. The goal: retrofit the seniors' 2018 E-Practicum and never fall below it, add pre- and post-practicum, add the company map, keep Encrypt-then-MAC, and add the skill assessment last. Defense about mid-January 2027.
- **Every task maps to a requirement ID** in that file (PRE-, DUR-, POST-, MAP-, ASM-, SEC-, PLT-). No ID means out of scope: ask aike to add it (with a source) before building.
- **Order of work:** the roadmap's packages (`docs/superpowers/plans/2026-11-27-defense-roadmap.md`), Must items first. A package with several tasks gets its own plan in `docs/superpowers/plans/` before code.
- **Done** means the requirement's "Done means" check passed in this session. Then, in the same commit: mark it ✅ with the date and proof (test names), recount the scoreboard (section 5), and mark the roadmap package ✅ when all its requirements are done.
- Changing the goal, a requirement, the E-Practicum floor decisions (section 3 there) or the roadmap order needs aike's OK.
- The definition does not override section 6 below: requirements that depend on unconfirmed institutional rules stay settings, not hard-coded rules.

## 2. Tech stack (verified from `package.json` and code)
- Next.js 15 (App Router), React 19, TypeScript 5, Tailwind CSS 3, lucide-react, ESLint 9 (`eslint.config.mjs`).
- Leaflet 1.9.4 + react-leaflet 5.0.0 for the company map (OpenStreetMap tiles; loaded in the browser only).
- In Next.js 15, page `params` and `searchParams`, and `cookies()`, are promises: await them.
- Supabase (`@supabase/ssr`, `@supabase/supabase-js`): Auth, Postgres and Storage (decision A1).
- Environment values live in `.env.local` (gitignored). Do not read, print, copy, or modify them unless the task requires it, and never expose their values.

## 3. Project structure
- `app/`: routes per role (`student/`, `faculty/`, `coordinator/` (also used by admins), `hte/`), plus `login/`, `messages/`, `faq/`, `endorsement/[id]` (printable letter) and `api/` (file downloads, CSV exports). Server actions live in each role's `actions.ts`.
- `components/layout/`: `AppShell.tsx` (responsive shell), `PortalLayout.tsx`, `RoleShell.tsx`.
- `components/ui/`: shared pieces (Card, Pill, Bar, Form fields and buttons, Table, Logo).
- `components/practicum/`: feature components shared by several roles.
- `lib/`: `auth.ts` (role checks), `access.ts` (who may see a placement), `db.ts` (queries and row mapping), `practicum.ts` (placement bundle, hours, phase locks), `crypto.ts` (Encrypt-then-MAC), `files.ts` (upload checks), `flash.ts` (form helpers and messages), `paths.ts` (safe redirects), `reports.ts`, `recommend.ts`, `constants.ts` and `types.ts`.
- `utils/supabase/`: browser, server, middleware and secret-key (`admin.ts`, server-only) clients.
- `supabase/migrations/`: every database change, timestamp-named. See `SETUP.md`.
- `docs/architecture/`: decision record, evidence matrix, evidence requests, analysis, collection guide.
- `docs/evidence/institutional/`: source PDFs (read-only evidence, never edit).
- `docs/system-definition.md` (goal, requirements, scoreboard), `docs/superpowers/plans/` (roadmap and per-package plans), `docs/changes/` (one note per finished change).
- `.claude/commands/handoff.md` (`/handoff`), `.claude/user-commands/startup.md` (master copy of `/startup`), `.claude/hooks/github-state.sh` (SessionStart: GitHub state).

## 4. Current implementation state
- **Auth:** Supabase Auth sign-in. Every portal layout and server action checks the role on the server (`lib/auth.ts`, `lib/access.ts`).
- **Data:** the database is reached only from the server with the secret key. Row-level security is on for every table with no policies, so the public key can read nothing; all permission rules live in the server code.
- **Files:** uploads are encrypted (AES-256-CBC + HMAC-SHA256) before they reach the private `documents` bucket and checked before they are opened.
- **Workflow rules:** statuses, checklists, required hours and similar rules are project settings or working decisions, not confirmed institutional rules (see section 5).
- **Tests:** unit tests in `tests/*.test.ts` (`npm test`) and Playwright browser tests in `tests/e2e/` (`npm run e2e`). GitHub Actions (`.github/workflows/ci.yml`) runs unit tests, lint, type check and build on every push; the browser tests need the dev database and run only on the PC.
- **Not built:** password reset by email, email/SMS notifications.

Do not describe planned features as implemented.

## 5. Architectural decisions
The source of truth is `docs/architecture/decision-record-a1-a5.md`. Read it before any work touching auth, data model, workflow, requirements, privacy, or Supabase.
- **DECIDED:** respect it. Reopen only for a concrete reason.
- **WORKING DECISION:** proceed on it, but do not treat its open parts as settled.
- **PENDING INSTITUTIONAL SOURCE:** do not turn it into an implementation requirement, a schema constraint, a status list, an eligibility rule, or a hard-coded workflow. Neutral work that does not depend on it may proceed (see "Work availability" in the record).
- The mock workflow, requirement lists, and eligibility rules in the prototype are **illustrative only**.

## 6. Institutional evidence rule (critical)
- Evidence documents establish what is known and what is still unknown. They are not a system specification.
- Do not invent practicum rules, stages, requirements, hour counts, roles, or forms.
- System scope is whole-school, but **that does not imply identical workflows across programs**.
- Do not generalize program-specific evidence to other programs unless an authoritative institution-level source or per-program evidence supports it.
- Do not implement a pending institutional rule as a hard system rule.
- Keep these categories distinct: formal policy, verified current practice, historical evidence, respondent evidence, inference, assumption.
- The 2016 IRR is not treated as current until matrix row C-1 is resolved.
- `docs/architecture/institutional-verification-matrix.md` is the source of verification status. If something is not there, it is unverified.

## 7. Development data safeguard
Use synthetic or mock data only (decision A5, development), unless a later explicit decision authorizes otherwise. Do not add real student, faculty, or company personal information. Do not copy real records from evidence files into code or fixtures. Use blank or anonymized samples only.

## 8. Coding workflow
- Inspect the relevant existing code and understand how it works before editing. Preserve the project's intent and conventions.
- Work only within the approved task and scope. Do not silently expand it. If something outside the scope is needed, stop and say what.
- Small, clearly scoped task: proceed autonomously within the approved scope.
- Large or architectural change: inspect first, explain the proposed approach and its risk, then proceed once the outcome is agreed.
- Make targeted edits. Preserve existing functionality. No unrelated refactors, redesigns, or cleanup. Nearby code may be changed only when genuinely necessary for the task.
- No new dependencies unless clearly necessary. Use compatible versions, not blindly the newest. Evaluate before upgrading existing ones.
- Follow existing conventions (Next.js App Router, TypeScript, Tailwind, the `@/` import alias, `components/ui` pieces).
- Separate verified facts from assumptions and inferences, in your reasoning and in your reports. Do not state an unverified cause or claim as fact.

## 9. Approval and safety
Ask for confirmation before:
- deleting existing files (scratch files you created during the current task are exempt);
- overwriting a file wholesale where existing work could be lost;
- major restructuring, or consequential moves/renames of files or folders;
- any Git history change (reset, rebase, amend, force, branch deletion), and any commit or push;
- changing credentials, secrets, or `.env*` files;
- system-level installs, configuration, or environment changes;
- widening the task beyond what was approved.

Branch and push rules (owner, 2026-11-24):
- Commit only to `feature/coordinator`, checked out directly: it is what Vercel deploys. Run `git branch --show-current` right before every commit.
- Push only on aike's OK: every push deploys live. After a push, aike checks the Vercel deployment.

Approval of one task is not approval of a later one. Part of `docs/` is committed, but newer files there may still be untracked (check `git status docs`); untracked files have no Git history, so treat them as irreplaceable.

## 10. Validation
Scripts (`package.json`): `dev`, `build`, `start`, `lint`, `test`, `e2e`, plus data scripts `seed`, `seed:demo`, `uat-data`, `backup`, `demo-data`, `cleanup-test-data` and `setup:keys` (never run `setup:keys`: it regenerates the encryption keys).
- `demo-data` (defense demo data, PLT-3) and `cleanup-test-data` (test leftovers on the live database) are dry runs by default; `-- --apply` changes data and refuses without today's `npm run backup`; `demo-data -- --remove` deletes exactly what `--apply` added. Run `--apply` or `--remove` only on aike's OK: the live site uses the same database.
- Never claim a check passed unless you ran it in this session and saw it pass.
- After meaningful changes, run `npm run build` (includes the type check). `npx tsc --noEmit` is acceptable as a faster type check.
- `npm run lint` runs ESLint 9 with `eslint.config.mjs` (Next.js core-web-vitals and TypeScript rules).
- `npm test` runs the unit tests in `tests/*.test.ts` (encryption, hours, grades, requirements and more) with Node's built-in test runner.
- `npm run e2e` runs the Playwright tests in `tests/e2e/` against a running app (`E2E_BASE_URL`, default `http://localhost:3000`); they need the dev database, so run them only when that is available. The demo password goes in `E2E_PASSWORD` in the shell for one run only, never in a file.
- Stop `next dev`/`next start` before `npm run build`. On Windows a stopped background server can keep running: check port 3000 is free (`Get-NetTCPConnection -LocalPort 3000 -State Listen`) and stop that PID if not (lessons-learned 2026-11-27).
- Written code is not "done". Done means the behavior works, relevant existing behavior still works, and the relevant checks pass. If a check fails, investigate whether the change caused it.
- Report results honestly, including what could not be verified and why. For UI changes, check the affected routes when feasible.
- Verify that a fix addresses the underlying cause, not only the visible error.

## 11. Communication
- Outcome first, then a brief summary of what changed, what was verified, and what failed.
- Concise progress updates. No running narration.
- Do not re-ask when the intended implementation is already clear. If a material ambiguity blocks a consequential decision, ask one focused question.
- Interrupt only when blocked, when scope must change, when a risky action needs confirmation, or when an uncertainty could change the result.
- Explain technical decisions practically.

## 12. Coding preferences
- Practical, simple, readable code. Avoid overengineering.
- Targeted edits that keep the existing architecture. Full files only when the file is small or a full file is genuinely useful.
- No unnecessary dependencies and no unnecessary refactors.
- Inspect before changing.
- Implementation requests: implement first, then give a practical summary of what changed and why. Comment only where it helps.
- Learning requests (the user explicitly wants to understand something): explain first, starting with a concrete example.
- Investigate problems independently before asking questions. Verify a suspected cause instead of assuming it.

## 13. Documentation
- Do not silently rewrite architecture or evidence documents to make the implementation look more certain.
- Documentation changes must reflect the actual evidence and implementation state, and say what is still pending.
- Never edit the source PDFs in `docs/evidence/`.
- The README is known to be outdated. Correcting it is a separate approved task.

## 14. Separation of concerns
Keep these apart and do not let one stand in for another:
- **Project instructions:** this file (how to work in this repo).
- **Architecture decisions:** `decision-record-a1-a5.md` (what is decided and what is pending).
- **Institutional evidence:** the evidence matrix, request list, and source PDFs (what is known and unknown).
- **Product definition:** `docs/system-definition.md` (what we build and when it is done; section 1a). It is the owner's scope decision, not institutional evidence and not a source for practicum rules. The prototype, the README and plans are not a specification.
- **Implementation:** the source code, which currently reflects prototype behavior.
- **Git history:** commits and branches. Do not rewrite or add to them without confirmation.

## 15. Lessons learned (fix it, then record it)
When something goes wrong (a bug that slipped through, a wrong assumption, a workflow mistake, an instruction that was misread), fixing the result is not enough:
1. Fix the underlying cause.
2. Add an entry to `docs/lessons-learned.md`: date, what happened, the cause, the fix, and the rule that prevents it next time. Say whether the cause is verified or a suspicion.
3. If the rule should guide every session, propose adding it to this file (state the exact line) and add it once the owner agrees.
Read `docs/lessons-learned.md` before work in an area it lists. Record real incidents only, not hypothetical risks.

## 16. Owner decisions (moved from the handoff on aike's OK, 2026-12-13)
- **One question at a time** (2026-12-08/09): when something needs aike's answer, ask one question, wait, then ask the next.
- **Sign-ins** (2026-12-09): in tests Claude signs in to demo accounts itself and announces each sign-in. On the live site aike signs in; Claude never types the password.
- **Notices in tests** (2026-12-08/09): a test may send notifications to demo users only with aike's OK, and they are deleted right after the test.
- **Phases run in order** (2026-12-12): a student finishes every step of a phase before the next phase opens. This comes from aike's experience, not a school document, so it stays behind each program's Phase lock setting (`lib/phases.ts`), never a hard rule (section 6).
- **Colours** (2026-12-13): MCL blue `#1F5BB0` (Tailwind `action`) for buttons and links in every role. Red only for the logo, errors, rejections, danger buttons, Cancel (it stops a change; aike 2026-12-13) and Log out; amber for what a student must fix.
- **No freezing loading boundaries** (2026-12-09): do not add a route `loading.tsx` to a portal where it freezes same-page action refreshes (lessons-learned 2026-12-09).
- **Server limits match the form** (2026-12-11): every text field's server-side length limit equals its `maxLength` in the form, so the server never refuses what the form let through.
- **Handoff tests** (2026-12-13): aike's OK when a handoff test is added (`tests/e2e/handoffs/`) covers its later runs; each run deletes the notices it sent and fails if any is left (`docs/walkthrough/PROJECT.md`, Cleanup).
