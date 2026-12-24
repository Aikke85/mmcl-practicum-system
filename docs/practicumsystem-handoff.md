# Handoff (snapshot: 2026-12-21, PC synced with GitHub `aecbe89`; prepared for the move from Claude to Gemini)

## 0. Check first: this file is a snapshot, GitHub is the current state
1. `git fetch --prune`
2. `git for-each-ref refs/remotes/origin --format="%(refname:short) %(objectname:short) %(committerdate:short) %(subject)"`
3. `git log --oneline -5 origin/feature/coordinator` → what Vercel deploys.
4. `git status -sb` and `git branch --show-current`
Compare with section 7. If they differ, GitHub wins: tell aike what differs, then update section 7. In Claude Code the SessionStart hook (`.claude/hooks/github-state.sh`) prints this; in any other tool, run the commands by hand.

## 1. Task
Roadmap package 10, **Defense walkthrough** (PLT-4), ⚠️. Scoreboard (`docs/system-definition.md` section 5): **56/57 Must done, 1 partly (PLT-4)**. Defense about mid-January 2027: finish and prove what exists, avoid large changes.

## 2. Done since the last handoff (2026-12-18 to 12-20, 18 commits by the groupmate darren, all pushed)
Details and test results are in `docs/changes/2026-12-18-*` to `2026-12-20-*`.
- **Microsoft sign-in** for school users, activation codes for supervisors, practicum list upload, access requests, Switch role (`0c61e99`, `5ca56ea`, `c4ac5de`, `2b1021b`). **The live site accepts Microsoft only** for school users (`f6ceded`, `LIVE_LOGIN_MODE` in `lib/login-config.ts`).
- **Partner companies** from one CSV list; 197 real companies and their agreements loaded (`f118d18`, `4ce01fa`); map positions for 21 (`9b1b951`). DUR-14, MAP-1.
- **Interface** (PLT-4): lists in pages with search, first click on a map pin works, new logo that opens home, loading bar, phone pages scroll, "Memorandum of Agreement" in full (`cee54dc`, `a4acbd9`, `2807cbf`, `67bd0bb`).
- **Change program** for coordinators, advisers and students, admin only (`8923431`, `bcbac6a`; DUR-1). Resume no longer asks for a photo (`c69936f`).
- **Grades and evaluations encrypted** for new saves (`f850b3a`, `aecbe89`; extends SEC-1). Existing rows: see section 3.
- **Checks on this PC, 2026-12-21, at `aecbe89` plus the uncommitted files in section 6:** build OK, lint 0 errors (2 old warnings), `npm test` 224/224. Browser tests not run.

## 3. Next, in order
1. **Databases: keep both for now** (aike, 2026-12-21). Change nothing: the live site stays on `practicum-dev`. When it moves to the clean one is not decided; ask again before the demo accounts are set up. There are two Supabase projects (aike, 2026-12-21): `practicum-live` is the cleaned one, `practicum-dev` is the old one with the demo data. Checked 2026-12-21: both have the same 21 migrations and send Microsoft sign-in to Microsoft; `practicum-live` has 201 companies, 7 users and no grades. **The live site still uses `practicum-dev`.** Moving it means changing Vercel's Supabase settings, which only aike approves. Ask first whether the defense demo needs the demo data on the live site (step 3).
2. **Finish the grade encryption** (`docs/superpowers/plans/2026-12-20-encrypt-grades-evaluations.md`, rollout steps 5 and 6; each needs aike's OK). Checked 2026-12-21 on `practicum-dev`: 0 of 32 results converted (8 each: final grades, presentation scores, adviser results, supervisor evaluations). Order: `npm run backup`, `npm run encrypt-evaluations` (dry run), then `-- --apply`, the related browser tests, and later the migration that drops the old columns.
3. **Prepare the defense demo with real Microsoft accounts on the live site** (aike, 2026-12-21). `LIVE_LOGIN_MODE` stays `microsoft`. How it works, from the code (`lib/session.ts`, `app/auth/callback/route.ts`): one school account can hold several roles, one record per role, and Switch role changes between them; it can be **only one student**. Supervisors use a separate email and a password. Nothing is set up yet. In order:
   - ✅ **Each groupmate uses their own school account** (aike, 2026-12-21), so a request can pass between people on separate devices. Still needed: each groupmate's agreement, and who plays which role.
   - Get aike's OK for a written exception to decision A5: real names and emails on the accounts, invented practicum data only. Never write those names or emails in a file; the repository is public.
   - **Database:** aike keeps both for now, so the live site stays on `practicum-dev`. Confirm it is still the one for the defense before setting up accounts. Claude recommends it: it holds the demo data, and aike said the old database is for the demo and testing the real Microsoft login. The accounts must be set up in the database the live site will use at the defense.
   - Rewrite `docs/defense/demo-walkthrough.md`: it uses many demo students and passwords. With few accounts, follow fewer students.
   - Set up the accounts and their practicum data (backup and aike's OK first), then rehearse on the live site. Two roles on one Microsoft account passed on the live site (darren, 2026-12-19); the full story has not been tried.
   - Agree a fallback in case the internet or Microsoft sign-in fails, for example localhost or a recording.
4. **Backup admin for the live site:** none on `practicum-dev` (checked 2026-12-21). `npm run backup-admin`, aike sets the password.
5. **Browser tests** that were not run after the sign-in and encryption changes: lifecycle, handoffs, sweep. Known outdated: see section 5.
6. **Rest of PLT-4:** F12 (live-site timing), F13, the final demo script and a second run.
7. ⏸ **Waiting on aike:** review of darren's decisions 2 to 7 (section 4); accept or review Claude's staff verdicts of 2026-12-14; a requirement ID for Microsoft sign-in (suggested SEC-4) and an update of decision A2; SEC-1's wording; ASM-6 (4 questions, one at a time, `docs/superpowers/plans/2026-12-13-asm6-coordinator-skill-areas.md`); PRE-12 and PRE-13 browser check; 030K print check; intent form code "OVPAA-030A"; matrix row C-2; PRE-11.

## 4. Decisions not yet in CLAUDE.md (each needs aike's OK to move there)
- Notices about a student go to the program's coordinators only; admins only when the program has none (aike, 2026-12-14).
- Every role's notices live under the bell, not on the home page; the menu does not repeat the count (2026-12-12, 2026-12-14).
- Still pending from before: name "MMCL Practicum System"; Rate your company online plus 030K copy; automatic steps show progress; assessment taken once (ASM-5); coordinator manages skill areas (ASM-6).

### Made by darren, waiting for aike's review
aike lent darren the Claude account and did not work on the system from 2026-12-15 to 12-20 (aike, 2026-12-21). So where a note, plan or commit dated 2026-12-15 to 12-20 says "aike", "owner" or "on aike's OK", read it as **darren's decision**. The work is live; aike has not reviewed it. Number 1 is answered; go through 2 to 7 with aike one at a time, then write the answer here:
1. ✅ **Accepted by aike, 2026-12-21** ("Keep Microsoft-only"): the live site accepts only Microsoft sign-in for school users.
2. Real partner company names and agreement dates are in the system (197 companies), an exception to decision A5's synthetic-data rule.
3. The resume requirement no longer asks for a photo. The 2016 IRR mentions one; whether it is current is unconfirmed (matrix C-1).
4. Staff cannot reset the password of a Microsoft account or a supervisor.
5. A student moved to another program gets its checklist, hours and coordinator; section and adviser are cleared.
6. Grades and evaluations are stored encrypted (plan marked "approved"; migration `20261220141130` applied).
7. The two Microsoft sign-in migrations of 2026-12-18.

## 5. Traps
- **Never run seed, demo-data, cleanup or browser tests against `practicum-live`.** It is the clean database and already has 3 Microsoft logins (checked 2026-12-21). Those scripts follow the Supabase address in `.env.local`, so confirm with aike which project it points to before running any.
- **The GitHub repository is public** (checked 2026-12-21). Never commit passwords, keys, personal data or the company list file.
- **The live site and local development share `practicum-dev`.** A script or test run locally changes what live users see. Every push to `feature/coordinator` deploys.
- **Never run `npm run setup:keys`**: new keys make every encrypted file and grade unreadable.
- **Don't run code older than `f850b3a`** against the database: it shows newly encrypted grades as missing.
- **`DEMO_PASSWORD` changed on 2026-12-18** and lives only in `.env.local`. Not checked: whether this PC's file has the new value, `LOGIN_MODE` and `MS_TENANT_ID`. If local sign-in fails, ask aike to compare with darren's file privately.
- **One Playwright run at a time**: tests share the database and clean notices by time.
- **Outdated or blocked browser tests:** `renewal-proofs` test 1, `access` (the two "[Carlo]" refusals), `company-feedback` "sees Gian's company evaluations", `pre-practicum` PRE-3 (the last two need demo data that changed).
- **Staff verdicts of 2026-12-14 are Claude's calls**, not aike's words, until aike accepts them.
- One real school login from Microsoft testing may still be in `auth.users`; it is to be deleted after testing (A5). Not checked.
- `docs/status/system-facts.md`, `docs/status/README.md` and `docs/changes/2026-12-18-microsoft-login.md` still hold older lines ("not merged", old test counts). `git log` wins.
- `npx tsc --noEmit` had 2 old errors in `tests/demo-data.test.ts` (last seen 2026-12-18). Don't run Prettier.

## 6. State (2026-12-21)
Branch `feature/coordinator` at `aecbe89`, equal to GitHub. Vercel's status on `aecbe89`: deployment completed. Uncommitted on this PC, waiting on aike:
- `app/coordinator/checklist/page.tsx` (phone layout), `docs/lessons-learned.md` (2026-12-13 password-filter lesson), `docs/defense/2026-12-13-coordinator-verdicts.md`, `tests/e2e/f12-timing.spec.ts` (temporary timing test).
- This handoff, the folder `gemini-transition/`, and `AGENTS.md` (the short rules other AI tools load; it sends them to `CLAUDE.md`, which stays the full version). `AGENTS.md` has not been tried in Antigravity yet.
- Never commit `.playwright-mcp/` or `test-results/`.
Git stash `presync 2026-12-21` is a safety copy of the first two files; drop it once they are committed.

## 7. Branches and deploys
| Branch | Where | Commit | Role |
|---|---|---|---|
| `feature/coordinator` | GitHub and this PC | `aecbe89` | Vercel deploys it. |
| `main` | GitHub | `e0ba83d` | Initial commit only; kept. |
| `uat/coordinator-partners`, `uat/day2`, `claude/jarvis-improve-2026-11-10`, `fix/legion` | this PC only | old | Not used; deleting needs aike's OK. |
