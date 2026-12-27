# Tools reckoning: what we use to evaluate and refine the system (2026-11-20)

aike asked for a survey of the tools and plugins available to evaluate and refine the system, for UI/UX and above all functionality, grouped by expertise. Sources:
- what is installed in this Claude Code setup (plugins, skills, agents, connectors)
- the Anthropic plugin directory, searched on 2026-11-20
- one live check: the Supabase advisors, run against `practicum-dev`

**Legend:**
- ✅ installed, use it
- ➕ in the directory, worth adding
- ⏸ in the directory, not now
- ⚠ works through hooks on every turn ("privileged" reach): add only with care

## The short answer

1. **Superpowers is the right recommendation** for *how* the work is done: plan → test first → debug systematically → verify before saying "done". It's installed. It doesn't test the app itself; it makes the person doing the work disciplined.
2. **Functionality** is covered best by what we built (`npm run e2e`, 115 tests) plus two installed families nobody has used yet on this system:
   - **Ultron**, for attacking the app
   - **FRIDAY / house-party-protocol** (JARVIS), for independent checks
3. **UI/UX** is covered by the installed **Design** plugin, your own **ui-consistency-guardian**, and the usability kit. But real users (the SUS rounds) beat any tool here.
4. **Add three plugins, nothing more:**
   - **Vercel**: the live site, deploys, performance on the real server
   - **Supabase (official)**: database best practices next to the connector we already have
   - **Axe Accessibility (Deque)**: keyboard-guided accessibility tests and fixes

   Sentry comes later, once there's a Sentry account.

## By expertise

### 1. How the work is done (process and discipline)

| Tool | Status | What it does for us | When |
|---|---|---|---|
| **superpowers** (`brainstorming`, `writing-plans`, `test-driven-development`, `systematic-debugging`, `verification-before-completion`, `requesting-code-review`, `dispatching-parallel-agents`, `using-git-worktrees`) | ✅ | Makes every change follow plan → failing test → fix → proof. `verification-before-completion` is the one that would have caught "done" claims without evidence. | Every build or fix task |
| **JARVIS** (`using-jarvis`, `proof-gate`, `plan-drift-check`, `approval-gates`, `loop-breaker`, `clean-slate-protocol`, `workshop-log`) | ✅ | The mission system: picks specialists (MK1–MK10), forces proof before "done", and stops scope creep. Overlaps with superpowers, so use one per task, not both. | Bigger missions (a feature across roles) |
| **JARVIS FRIDAY** (agent + `friday`) | ✅ | An **independent** status report: a fresh reviewer that never saw the build marks each feature Real, Claimed, Illusion or Unverified. | Before every gate, especially **before the Monday UAT** |
| **JARVIS house-party-protocol** | ✅ | Every specialist audits at once (read-only) and merges into one report. | Once before the defense or a launch |

### 2. Functionality: does it actually work?

| Tool | Status | What it does for us | When |
|---|---|---|---|
| **`npm run e2e`** (ours: Playwright + axe) | ✅ in the repo | 115 tests: access per role, attacks on server actions, the full practicum lifecycle, form errors, accessibility on 27 pages × 2 widths. | Before every push |
| **functionality-guardian** (your skill) | ✅ | End-to-end checks of a feature: handler → server → database → auth; spots mock data and fake success. | When a feature is new or changed |
| **JARVIS MK5 Inspector** (agent) | ✅ | Proves a feature works per role with real data paths, or reproduces a bug before it's fixed. | Bug reports during UAT |
| **`run`** (built-in) | ✅ | Starts the app and drives it to see a change working. | Quick checks |
| **Playwright MCP** (Microsoft) | ⏸ | Lets an agent drive a browser. We already have Playwright in the repo and the built-in browser pane, so it adds nothing. | — |
| **Kobiton** (mobile device farm) | ⏸ | Real phones in the cloud; paid account. Our phone checks run in a 390 px emulation and on the testers' own phones during UAT. | Only if the school needs a device matrix |

### 3. Breaking it on purpose (adversarial testing)

**Ultron** is installed and unused so far. It needs a Target Dossier (`.jarvis/dossier.md`) and Rules of Engagement first: it tests only the local or staging copy, never production, never real data.

| Sentry | Status | Attacks | Value for this system |
|---|---|---|---|
| **breach** | ✅ | Role and ownership bypass, injection, secrets, RLS | High: re-checks what our access tests cover, from an attacker's view |
| **chaos** | ✅ | Empty, huge or malformed input; double submits | High: our forms just changed to Zod schemas |
| **impostor** | ✅ | Confused first-timer, hostile user, keyboard-only and screen-reader users | High: UX evidence before real users |
| **drift** | ✅ | Slow network, small and old phones, time zones | Medium: students on phones and mobile data |
| **siege** | ✅ | Supabase down or slow | Medium: what users see when the database hiccups |
| **load** | ✅ | Many users at once, large tables | Medium: a whole batch logging DTR on Friday |
| **saboteur** | ✅ | Mutation testing: plants bugs to see whether our tests catch them | Medium: tells us if the 115 tests are strong |
| **vision** | ✅ | Independently re-runs each finding before it counts | Always, after any sentry |
| **critic** | ✅ | Attacks a document's argument | The thesis chapters |

### 4. Code review and security

| Tool | Status | What it does for us |
|---|---|---|
| **`/code-review`** (built-in; levels low to max, `ultra` = deep multi-agent cloud review, billed, you start it) | ✅ | Reviews a diff for bugs. Run it on the uncommitted `uat/day2` changes **before the commit**. |
| **`/security-review`** (built-in) | ✅ | A security pass on the changes. |
| **engineering** plugin (`code-review`, `testing-strategy`, `tech-debt`, `deploy-checklist`, `debug`, `incident-response`) | ✅ | `deploy-checklist` fits the Day 5 push; `incident-response` fits a problem during UAT. |
| **JARVIS MK6 Shield** (agent) | ✅ | Role checks, RLS, secrets, input validation, OWASP Top 10, the RA 10173 privacy notice. |
| **`simplify`** (built-in) | ✅ | Cleanup without changing behaviour. After UAT, not before. |
| OWASP Security Audit / Security Audit Loop (community) | ⏸ | Overlaps with Ultron breach + `/security-review` + MK6 Shield. |
| **assurance** (community) | ⏸ ⚠ | Hooks into every turn and checks changes against the tests that ran. Same job as JARVIS proof-gate and superpowers verification; adding it would double up. |
| **Critique** (community) | ⏸ ⚠ | "Permanent critical mode" through hooks on every prompt. Ultron critic and the reviews above cover this without changing every turn. |

### 5. UI/UX design

| Tool | Status | What it does for us |
|---|---|---|
| **Design** plugin (`design-critique`, `accessibility-review`, `ux-copy`, `design-system`, `user-research`, `research-synthesis`, `design-handoff`) | ✅ | Critique per page (hierarchy, usability, consistency); `ux-copy` for every button and error message; `research-synthesis` turns UAT notes into themes. |
| **ui-consistency-guardian** (your skill) | ✅ | Page-vs-page consistency across the Student, Adviser and Coordinator modules. Run it on all six roles after the redesign. |
| **frontend-design** | ✅ | Guidance for new UI. Use it only for new pages: we follow the style guide now. |
| **JARVIS MK3 Stylist** (agent) | ✅ | Checks each new page against `docs/design/style-guide.md`. |
| **Usability kit** (ours: `docs/status/uat/usability-test-script.md`, `sus.md`) | ✅ | The real test: 5 people per role, task success, time, SUS. No tool replaces this. |
| Figma (connector) | needs sign-in | Only if the team designs in Figma; we design in code. |
| AI Ready Design System, Mobile Design System | ⏸ | For Figma libraries and new mobile apps. Not our case. |

### 6. Accessibility

| Tool | Status | What it does for us |
|---|---|---|
| **axe in `npm run e2e`** | ✅ | WCAG 2.2 A/AA on every main page, desktop and phone. 0 violations today. |
| **design:accessibility-review** | ✅ | Manual WCAG audit: what axe can't detect (meaning, order, keyboard flow). |
| **Ultron impostor** | ✅ | Keyboard-only and screen-reader walk-throughs. |
| **Axe Accessibility** (Deque, partner) | ➕ | The axe MCP server: scan → fix → verify in a loop, **including keyboard-guided tests**. That part fills a real gap. |

### 7. Performance

| Tool | Status | What it does for us |
|---|---|---|
| **Our baseline script** + **Vercel Speed Insights** (added 2026-11-17) | ✅ | Lab numbers (LCP 1.9–2.1 s on the slow pages) and, once turned on in Vercel, real users' numbers. |
| **Vercel** plugin (partner): `performance-optimizer` agent, `next-best-practices`, `react-best-practices`, `vercel-functions`, `deployments-cicd`, `env-vars`, `status` | ➕ | Checks the **live** site, which we can't do from here today. Day 3's open item was "function region near the database" (Supabase is in ap-southeast-1); this is how to check and fix it. It also confirms deploys on Day 5. |
| **Perf Profiler** (Lighthouse / Core Web Vitals, community) | ⏸ | Explains Lighthouse results. Our pages are already in "good"; revisit only if Speed Insights shows real users are slow. |

### 8. Database and backend

| Tool | Status | What it does for us |
|---|---|---|
| **Supabase connector** (already connected) | ✅ | Live checks of the real project. **Ran today (2026-11-20) on `practicum-dev`:** see below. |
| **Supabase** plugin (official, partner): `supabase`, `supabase-postgres-best-practices` | ➕ | Postgres and RLS best practices built in, next to the connector. Useful when the migrations for SIP option B or a test database are written. |
| supabase-expert (community) | ⏸ | Same ground as the official plugin. |

**Supabase advisors, 2026-11-20:**
- **Security:**
  - "RLS enabled, no policy" on 32 tables (INFO). **Intended:** deny-by-default, all access through the server (decision record, A5 working decision).
  - "Leaked password protection disabled" (WARN). **Needs the Pro plan**; on Free it could be done in our own account code.
- **Performance:** 31 "unused index" notices (INFO). Expected with demo-sized data; keep the indexes.
- **No errors.**

### 9. Release and operations

| Tool | Status | What it does for us |
|---|---|---|
| **JARVIS MK7 Launcher** (agent) | ✅ | Deploy pipeline, env vars, backups, release prep. |
| **engineering:deploy-checklist** | ✅ | The checklist for the Day 5 push. |
| **Vercel** plugin | ➕ | See section 7. |
| **Sentry** (partner) | ⏸ until there's an account | Errors from the live site with stack traces, alerts, debugging. Add it when aike creates a free Sentry project. |
| **context7** (docs lookup) | ⏸ | Up-to-date library docs. Nice to have, not needed for UAT. |

### 10. Research and thesis

| Tool | Status | Use |
|---|---|---|
| capstone-researcher, citation-guardian, expert-mode, deep-research, write-like-me | ✅ | RRL, checking citations (e.g. Nielsen 2000, Brooke 1996 in the usability kit), defense prep, writing in your voice. |
| Ultron **critic** | ✅ | Attack a chapter the way a panel would. |

## Recommended lineup and order

**Before Monday's UAT** (installed, no setup):
1. **`/code-review`** on the uncommitted changes (medium level), then commit.
2. **FRIDAY** report: an independent "what's real" check before the push.
3. **Ultron** with a dossier for the local copy: **breach**, **chaos** and **impostor** first, each finding confirmed by **vision**.
4. **design:design-critique** + **ui-consistency-guardian** across the 6 roles; fix only what's quick.
5. **engineering:deploy-checklist** for the push to `feature/coordinator`.

**Add these:**
- **Vercel** plugin: needed to confirm the deploy and check the function region.
- **Supabase** (official).
- **Axe Accessibility** (Deque).
- **Sentry** after creating an account.

**During and after UAT:**
- **design:research-synthesis** on the testers' notes, plus the SUS scores
- **JARVIS MK5** for each bug report
- **Ultron drift, siege and load** before the defense
- **house-party-protocol** as the final audit

**Not adding:**
- Playwright MCP, Kobiton, the community security audits, Perf Profiler, supabase-expert: they duplicate what we have.
- assurance and Critique: they hook into every turn and duplicate JARVIS proof-gate and superpowers verification.
- The Figma-only and mobile design systems: not our case.
