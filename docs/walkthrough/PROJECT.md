# Walkthrough settings for the MMCL Practicum System (PLT-4)

How this project runs the method in [METHOD.md](METHOD.md). The method is the same for every project; this file is what is specific to this one. Design: `docs/superpowers/specs/2026-12-13-walkthrough-system-design.md`. Run a walk with `/walk <role> <function>`.

## Accounts

One demo account per role (synthetic; emails from `ACCOUNTS` in `tests/e2e/helpers.ts`). The password is never written here, typed into the chat, or printed.

| Role (key) | On screen | Demo account |
|---|---|---|
| `student` | Student Intern | `2099gstudent@live.mcl.edu.ph` (Gian, BSIT, at NorthPeak) |
| `adviser` | Practicum Adviser | `2099radviser@live.mcl.edu.ph` (Ramon, Gian's adviser) |
| `hte` | Company Supervisor | `northpeak@example.com` (Gian's supervisor) |
| `coordinator` | Practicum Coordinator | `2099mcoordinator@live.mcl.edu.ph` (Maria) |
| `ospge` | OSPGE Staff | `2099oospge@live.mcl.edu.ph` |
| `admin` | Administrator | `2099aadmin@live.mcl.edu.ph` |

Demo records the tests use: `DEMO.gian` and `DEMO.carlo` (BSCS, another program, adviser and company) in `tests/e2e/helpers.ts`. Other states (pending, returned, withdrawn) may need other demo students: list the gap on the card and ask aike before any `npm run demo-data -- --apply`.

## Local build

1. Stop any running `next` server; check port 3000 is free: `Get-NetTCPConnection -LocalPort 3000 -State Listen` (stop that PID if it isn't).
2. `npm run build`, then `npm start` (in the background).
3. Base URL `http://localhost:3000`. Commit walked: `git rev-parse --short HEAD` (write it on the card as `Walked at:`).

## Sign-ins

- **Local build:** Claude signs in to the demo accounts itself (the tests take the password from the seed file only for localhost) and says each time which account it is using (CLAUDE.md 16).
- **Live site** (https://mmcl-practicum-system.vercel.app): aike signs in; Claude never types the password.
- By hand in the browser pane: sign out with the app's Log out, then sign in as the receiver. In tests: `actAs(page, role)`.

## Cleanup

The local build and the live site share **one database**. So:
- A test or walk that sends notices to demo users needs aike's OK first, and deletes them in the same run. For a handoff test, the OK given when it is added covers its later runs (aike, 2026-12-13; CLAUDE.md 16).
- Test records carry the text `[walk-test]` so they can be found and deleted even after a crash.
- Helpers in `tests/e2e/handoffs/handoff.ts`: `startHandoff()` (the database server's time), `actAs(page, role)`, `deleteTestNotices(since)`, `leftoverNotices(since)`, `demoUserIds()`.
- Every handoff test has this shape:

```ts
const since = await startHandoff();
try {
  // sender acts; await actAs(page, "<receiver>"); assert it arrived and can be acted on;
  // await actAs(page, "<sender>"); assert the result
} finally {
  // delete any [walk-test] record the test made
  await deleteTestNotices(since);
  expect(await leftoverNotices(since)).toBe(0);
}
```

## Checks

| What | Command | Passing means |
|---|---|---|
| Build and types | `npm run build` | "Compiled successfully" |
| Lint | `npm run lint` | 0 errors (2 old warnings known) |
| Unit tests | `npm test` | all pass |
| Handoff tests | `npx playwright test tests/e2e/handoffs` (local build running) | all pass, 0 notices left |
| Automatic page check | see [Sweep](#sweep) | runs; every item sorted on the card |

`npx tsc --noEmit` also fails on `tests/demo-data.test.ts` lines 140 and 142 (old, known).

## Sweep

The automatic page check (`tests/e2e/sweep.spec.ts`), read only, laptop and phone width: sideways scroll, cut text, overlapping text, console errors, failed pages, broken links, two links to one place, old words, red used for an ordinary action. Findings never fail the run; they go to `tour-shots/<role>/sweep.json`.

```powershell
$env:SWEEP="1"; $env:SWEEP_ROLES="student"; $env:SWEEP_PAGES="/student/companies"; npx playwright test tests/e2e/sweep.spec.ts
```

Leave `SWEEP_PAGES` out to sweep every page of the role.

## Rules that apply to every walk (CLAUDE.md)

- Every fix carries a requirement ID (CLAUDE.md 1a); this system itself is PLT-4.
- A finding that turns on a school rule is a **Decide**, never a hard-coded rule (CLAUDE.md 6).
- Questions to aike one at a time, as developer to client: the effect, the choices, a recommendation.
- Colours, loading boundaries and form limits: CLAUDE.md 16.
- Commit on `feature/coordinator` and push only on aike's OK.

## Lessons

From the Student walk, 2026-12-12/13 (moved from the earlier framework draft).

**What the Student findings were, and whether a machine could have found them:**

| Kind | Example | Found by | Machine? |
|---|---|---|---|
| Layout breaks | "Rate your comp…" cut in the phone's More menu; the 030K header overlapping on a phone | Claude, by looking | Yes: cut text, overlap, sideways scroll (sweep) |
| Old words | FAQ used old page names ("Weekly Reports", "Dashboard"); "CCIS" in the title | Claude, aike | Mostly: old-word list in the sweep |
| A status that lies | "To submit" on a step the system ticks itself | Claude | Yes, as a rule test |
| Sections that disagree | "9 of 24 steps done" beside "7 remaining"; two buttons to one page | aike | Partly: same-target links in the sweep; counts need eyes |
| Demo data that makes no sense | notices out of order; links to the wrong page | aike | Yes: a data check |
| Silent bugs | resending a journal silently replaced it and restarted reviews | Claude, from the code | Yes, once known: a test per bug |
| Taste and workflow | prefilled journal; 030K online plus a printable copy; phases in order; the system's name | aike | No: aike's decisions |

About half the findings were mechanical and could have been caught before aike looked; the other half were decisions only aike can make.

**Other lessons:**
- Look *and* read: reading the code missed the More-menu cut and the 030K overlap; looking missed what a status meant.
- The demo data has to tell a coherent story first (`npm run demo-timeline`), or aike's time goes to data noise.
- Every state needs a demo user in it: "pending", "withdrawn" and "3+ ratings" could not be seen (PRE-13 stayed ⚠️ for this reason).
- Deleting test notices by hand is slow and easy to forget: the handoff helpers do it and check.
- One question at a time worked; holding the Decide questions to the end of a review saved round trips.
- A commit per function kept each push small and easy to check on Vercel.
- The browser pane cannot fetch other local ports or open app pages in a frame: check pages one by one.

From walking Student 7 (Endorsements), 2026-12-13:
- **A handoff fans out further than the six demo accounts.** A request notifies every coordinator of the program and every admin, and the walk's sender may be another demo student (Andrea). The first cleanup counted only the six accounts in `ACCOUNTS`, so it would have left notices behind while reporting 0. Fixed before any notice was sent: cleanup now covers every synthetic account (`SYNTHETIC_EMAIL` in `handoff.ts`; all 49 accounts in the database match it, checked 2026-12-13). Rule: before proving a handoff, list *every* receiver from the code, and check the cleanup reaches each of them.
- **Finding fields in a test.** `Field` wraps the input in its `<label>`, so a select's accessible name includes its chosen option ("Company Choose a company") and `getByLabel(…, { exact: true })` never matches: use `[name="…"]`. `PageSection` puts its id on the heading, not the section: use `getByRole("region", { name: "<title>" })`. Give handoff tests `actionTimeout: 15_000`, so a stuck step names itself instead of waiting four minutes. (The first runs failed on these before anything was left behind; cleanup in `finally` held each time.)
