# 2026-12-14: every role walked; aike's answers and the delegated fixes (PLT-4)

## What changed
- **Student walk, functions 7 to 11** (`fcbe74c`): at the open-request limit the endorsement form gives way to how to free a slot (F1); the host evaluation notice links the adviser and the coordinator to the student (F3, aike: "Add link").
- **Notice receivers** (`fcbe74c`, aike: "Coordinators only"): every notice about a program's student (endorsement request and outcome, uploads, host evaluation, P/F/C, acceptance, performance evaluation) goes to the program's coordinators, or every active admin when the program has none (`programNoticeReceivers`, `lib/receivers.ts`). Before, every admin got them too.
- **Adviser** (`c10d691`): notices moved from the home page to the bell, with a "See all updates" page (`/faculty/updates`); the menu no longer repeats the unread count for any staff role (XF1); time record shows the last 7 days first; announcements and FAQ wording.
- **Supervisor** (`44190d0`): same bell change (`/hte/updates`; HF1, aike: "Do what you recommend"); announcements wording; a day's rejection reason limited to 300 on the server, as in the form (HF3, in `fcbe74c`).
- **Coordinator** (`ba34a7d`): "Adviser endorsement" counts one mark per student this term (CD1); phone-table labels stay beside their values for every card table (CF3, `app/globals.css`); Audit Log details wrap on a phone (CF1).
- **OSPGE** (`2f43d5a`) and **Admin** (`c1a90c3`): postings note names the OSPGE; every Settings field's server limit equals its form `maxLength` (MF1).
- Ledgers per role in `docs/walkthrough/`, report `docs/walkthrough/2026-12-14-overnight-report.md` (`11136a0`).

## Who decided
aike answered F3, D2/D4/D6, D5 (keep, no notice), Adviser 1 (Good) and HF1. Every other staff verdict is **Claude's call on aike's delegation** ("Do all what you suggested", 2026-12-14), marked so in each ledger; aike has not yet accepted them.

## Checks
- `npm test` 184/184, lint 0 errors, build OK (2026-12-14, this tree).
- Handoff tests `tests/e2e/handoffs/` 26/26 (walk-queue session, local production build, 2026-12-14). Not re-run after HF1 (home page only; no notice changes).
- Seen in a local build: `tour-shots/verdicts-2026-12-14/` (gitignored).
- Not checked: the live deployment of `11136a0`.
