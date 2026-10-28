# CLAUDE.md — practicum-system

This file contains the project-specific instructions for developing and maintaining this repository. Its purpose is to preserve the project's architecture decisions, the boundaries of the institutional evidence, the approval requirements, and development safety. It is self-contained: everything needed to work safely in this repository is stated here.

## 1. Project purpose
CCIS Practicum Information System: a web app for managing student practicum (internship) placements and supervision. Three roles are represented in the code:
- **Student:** skill assessment, company discovery, application tracking, messages.
- **Faculty Adviser:** supervision management, company map, visit logs, reports.
- **Practicum Coordinator:** student monitoring, faculty assignment, requirements review, export eligibility, notifications.

The project owner has set the target scope to the **whole school**, not only CCIS. "CCIS" in file names and UI text is legacy naming. Do not rename it unless asked.

## 2. Tech stack (verified from `package.json` and code)
- Next.js 14.2.35 (App Router), React 18, TypeScript 5, Tailwind CSS 3, lucide-react.
- Supabase (`@supabase/ssr`, `@supabase/supabase-js`) is the chosen backend (decision A1).
- **The README still describes Firebase/Firestore. That is outdated. Follow the code and the decision record, not the README.**
- Environment values live in `.env.local` (gitignored). Do not read, print, copy, or modify them unless the task requires it, and never expose their values.

## 3. Project structure
- `app/`: routes. `login/`, `student/`, `faculty/`, `coordinator/` (with sub-pages: students, students/[id], faculty, requirements, export, notifications), `supabase-test/` (temporary diagnostic route).
- `components/layout/AppShell.tsx`: responsive shell (sidebar, top bar, mobile tab bar).
- `components/ui/`: shared UI pieces (Bar, Card, Logo, MapPanel, Pill).
- `lib/`: `data.ts`, `coordinator-mock-data.ts` (mock data), `demo-auth.ts` (demo login).
- `utils/supabase/`: browser, server, and middleware Supabase helpers.
- `middleware.ts`: route protection.
- `docs/architecture/`: decision record, evidence matrix, evidence requests, analysis, collection guide.
- `docs/evidence/institutional/`: source PDFs (read-only evidence, never edit).

## 4. Current implementation state
**Prototype / mock / demo behavior. Do not describe any of this as production-ready:**
- **Data:** the dashboard and detail pages appear to render from hard-coded mock data. This is inferred from their imports of `lib/data.ts`, `lib/coordinator-mock-data.ts`, and `app/coordinator/students/student-data.ts`, and not every page was read line by line. Confirm for the specific page before relying on it. Those three mock datasets use different status and stage vocabularies.
- **Login:** a **demo only**. It stores a role in `localStorage` and a client-set cookie and does not call Supabase sign-in. The cookie is user-controlled, so it is **not real security**. The code itself calls it temporary and for UI testing.
- **Middleware:** `middleware.ts` honors that demo cookie. With no demo cookie, it falls back to a Supabase session check.
- **Supabase:** client, server, and middleware helpers exist, and sign-out is wired in `AppShell`. No sign-in flow, tables, schema, row-level security, or data-access code exist in the repo. What the remote Supabase project contains is unknown.
- **Not built:** real authentication, database schema, document upload, notifications backend, export logic, role-based access, field-level encryption.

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

Approval of one task is not approval of a later one. The untracked `docs/` folder has no Git history, so treat its files as irreplaceable.

## 10. Validation
Current scripts (`package.json`): `dev`, `build`, `start`, `lint`.
- **No test runner exists.** Never claim tests passed. State that none exist.
- After meaningful changes, run `npm run build` (includes the type check). `npx tsc --noEmit` is acceptable as a faster type check.
- `npm run lint` uses `next lint`, but no ESLint config or ESLint dependency was found, so it may prompt interactive setup. Do not run it blindly. Check the setup first and report what you found.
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
- **System specification:** not yet written. The prototype, the README, and any plan are not one. Do not create one unless asked.
- **Implementation:** the source code, which currently reflects prototype behavior.
- **Git history:** commits and branches. Do not rewrite or add to them without confirmation.
