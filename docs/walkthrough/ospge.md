# OSPGE Staff (`ospge`): walkthrough ledger

Method: [METHOD.md](METHOD.md). Settings: [PROJECT.md](PROJECT.md). Earlier walk, before this system: the OSPGE hand walk of 2026-12-10 (O1–O5, all fixed; `docs/status/features-by-role.md` section 6).

Walked overnight 2026-12-14 by Claude while aike slept ("do every user and every function"). The function list was built from `docs/status/features-by-role.md` section 6 and the OSPGE menu; **it was not shown to aike before walking** (aike asleep). No verdict is aike's yet, so every function is at most level 1.

Demo account: Olive OSPGE (demo), `2099oospge@live.mcl.edu.ph`. Receiver used: Andrea Cruz (demo, BSIT student). Every sign-in was printed by the test or the sweep.

Build walked: `fac3acf` plus the uncommitted walk changes in the folder (production build, `npm start`, localhost:3000), 2026-12-14.

## Ledger

| # | Function | Page | Level | Handoff | Open |
|---|---|---|---|---|---|
| 1 | Sign in (lands on MOA; other staff pages blocked) | `/login` | 2 Accepted | none | — |
| 2 | MOA list, filters, add / renew | `/coordinator/moa` | 4 Locked | proven 2026-12-14 on a synthetic company (OQ1) | — |
| 3 | Partner companies (add / edit, skill requirements) | `/coordinator/companies` | 4 Locked | proven 2026-12-14 on a synthetic company (OQ1) | — |
| 4 | Internship postings (publish / edit / close) | `/coordinator/postings` | 4 Locked | proven 2026-12-14 (no notice; the student finds it) | — (OF1 built) |
| 5 | Company ratings for the MOA review (POST-8, POST-10) | `/coordinator/companies/ratings` | 2 Accepted | none (reads only) | — |
| 6 | Profile, FAQ | `/profile`, `/faq` | 2 Accepted | none | — |
| 7 | Phone layout | all | 2 Accepted | none | — |

## Machine check (whole role)

2026-12-14: `SWEEP=1 SWEEP_ROLES=ospge`, 6 pages at 1366 and 390 px: **0 items** [Test sweep.spec.ts, `tour-shots/ospge/sweep.json`].

## Handoff tests

The OSPGE's actions (`app/companies-actions.ts`: `saveCompany`, `saveMoa`, `savePosting`) send **no notices** [Code]. What they hand over is data other roles read: the MOA status (coordinator's Partner companies, the endorsement MOA pill, students' company list), the company (student Companies, map, recommendations) and postings (student Companies).

`tests/e2e/handoffs/ospge.spec.ts`, 1 test, **1 passed** 2026-12-14; the posting was deleted after and no notice was sent [Test].

## Cards

### 1. Sign in
Task: "I want to get to the MOAs."
First look: Olive lands on MOA; the menu has only MOA, Companies, Company ratings, Postings, Profile, FAQ [Seen sweep laptop]. Blocking other staff pages: proven 2026-11-10 (features-by-role), not re-run tonight.
Machine check: 0 items [Test sweep].
Verdict: Good (Claude's call on aike's delegation, 2026-12-14)
Trust: 2 Accepted (no handoff)

### 2. MOA list, add / renew
Task: "I want to see which MOAs expire soon and record a renewal."
Files: `app/coordinator/moa/page.tsx`, `saveMoa`
First look: counts Active 8, Expiring within 60 days 2, Expired 2, Companies without an MOA 0; they agree with the table (Silang 14 days left and Cabuyao 26 days left are the two expiring; Tagaytay and Vantage expired; Calamba pending) [Seen laptop, `tour-shots/ospge/laptop/coordinator-moa.png`]. Filters All / Expiring soon / Active / Pending / Expired; "Add an MOA or a renewal" form below, with a line explaining that a renewal is a new MOA row.
Developer look: document link 500 and notes 1000 = server [Code].
Handoff: data only (coordinator Partner companies, endorsement MOA pill, student company list). **Not run**: saving changes a real partner's MOA; proven on synthetic companies by `ospge.spec.ts` and `renewal-proofs.spec.ts` (OQ1).
Not checked: the Document column is "—" for every MOA, so a document link was not seen.
OQ1 (yes, on aike's delegation, 2026-12-14): locked as "OSPGE 2+3 add a company and its MOA" in `tests/e2e/handoffs/ospge.spec.ts`. Olive adds the synthetic company "[walk-test] Lakeside Data Works", then an active MOA for it (2026-12-01 to 2028-12-01); the database holds exactly one MOA, active, with no document link (an MOA stores a link, never a file, so nothing goes to storage). No notice to anyone. Andrea finds the company under Companies; Maria sees it under Partner companies. Cleanup deletes every posting, MOA and company row named "[walk-test]…" and checks 0 are left; 0 notices left.
Verdict: Good (Claude's call on aike's delegation, 2026-12-14)
Trust: 4 Locked

### 3. Partner companies
Files: `app/coordinator/companies/page.tsx`, `components/practicum/CompanyForm.tsx`, `saveCompany`
First look: page renders at both widths; 0 sweep items [Test sweep]. Screenshots not opened tonight.
Developer look: all ten fields' form limits = server limits (200/120/300/120/150/150/200/40/2000/600) [Code]; duplicate names, map coordinates and slots checked on the server (O1–O3).
Handoff: data only; not run (OQ1).
OQ1: proven and locked with card 2 (same test).
Verdict: Good (Claude's call on aike's delegation, 2026-12-14)
Trust: 4 Locked

### 4. Internship postings
Task: "Bayside has an opening; put it where students will see it."
Files: `app/coordinator/postings/page.tsx`, `savePosting`, `app/student/companies/page.tsx`
First look: postings as cards on the phone (title, setup, closing date, tags, company, program, slots, Open / Closed, Edit), then "New posting" with competency levels [Seen phone, `tour-shots/ospge/phone/coordinator-postings.png`]. The page note says postings "for all programs are managed by the administrator", but the OSPGE manages them and the coordinator has no Postings page (OF1).
Task path: Company Bayside Cloud Works, title "[walk-test] Cloud Support Intern", description → Publish posting → "[walk-test] Cloud Support Intern saved." [Test].
Handoff: no notice to anyone; Andrea (BSIT) searches Companies for "Cloud Support Intern" and finds "1 posting matches", the posting under Bayside Cloud Works, Santa Rosa, with "Ask for a letter" [Seen `tour-shots/handoffs/ospge/4-2-student-finds-posting.png`]. Posting deleted after.
Developer look: title 150, description 3000, skill tags 600, allowance 200 = server [Code]. Students see a posting only when its company has an active MOA, it is open, for their program or all, and not past its closing date [Code].
Not checked: a posting for one program hidden from another program's students; editing and closing (proven by `renewal-proofs.spec.ts` earlier).
OF1 fixed (2026-12-14): the page note reads "Postings for every program are managed by the OSPGE (the administrator can too)." [Test] "OF1" (failed first, passes). [Seen] `tour-shots/verdicts-2026-12-14/ospge-postings-390.png`.
Verdict: Refine (Claude's call on aike's delegation, 2026-12-14)
Locked again: "OSPGE 4" passed in the full handoff run, 2026-12-14 [Test].
Trust: 4 Locked

### 5. Company ratings
Read-only, one printed page per company; 0 sweep items [Test sweep]. Proven by `company-feedback.spec.ts` earlier. Screenshots not opened tonight.
Verdict: Good (Claude's call on aike's delegation, 2026-12-14)
Trust: 2 Accepted (reads only)

### 6–7. Profile, FAQ, phone layout
0 sweep items [Test sweep]. Phone bottom bar: MOA, Companies, Postings, More [Seen phone].
Verdict: Good (Claude's call on aike's delegation, 2026-12-14)
Trust: 2 Accepted (no handoff)

## Findings

Status 2026-12-14 (Claude's call on aike's delegation): built OF1 and OQ1 (handoff test "OSPGE 2+3"). Proof on cards 2 and 4.

| ID | Kind | User's words | What | Proposal |
|---|---|---|---|---|
| OF1 | Fix (wording: queued) | "It says the administrator manages postings; I thought that was my job." | `app/coordinator/postings/page.tsx` line 121: "Postings for all programs are managed by the administrator." | "Postings for every program are managed by the OSPGE (the administrator can too)." |
| OQ1 | Not proven | — | MOA and company saves change real partner rows, so tonight's tests did not repeat them. | Already proven on synthetic companies (`ospge.spec.ts`, `lifecycle.spec.ts`, `renewal-proofs.spec.ts`); a handoff test would need a synthetic company that the student and coordinator then see. Worth adding? |

No bugs found in the OSPGE walk.
