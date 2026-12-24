# ASM-6: the coordinator manages the skill areas and questions of their program

**Decided by aike, 2026-12-13** (walkthrough, function 5). "The skill areas should be adjustable by the coordinator … the official criteria should be managed by the coordinator."
It changes the 2026-11-10 decision that the assessment is part of Settings, which belongs to the admin. The admin keeps every program as a backup.
Settings itself stays admin-only: the coordinator gets a separate page.

**Not in this package:**
- (b) the Google-Forms-style builder (question formats, order, shuffle). It stays with ASM-2, later.
- Reopening the test for a whole program when it changes. aike allowed a retake only for unforeseen problems (ASM-5), so this needs its own decision.

## How it works today
- There are six fixed areas, set in `lib/constants.ts` (`CLUSTERS`, `CLUSTER_LABEL`). They follow the TOPCIT areas in the manuscript.
- Each program's questions live in `skill_assessment.criteria.items` (`{ id, cluster, prompt }`). Only the admin edits them, in Settings → Skill assessment, as text lines in the form `cluster: statement`.
- Companies and postings store a minimum level per area key (`competency_requirements`). The OSPGE sets it on the company form, which shows one box for each of the six areas.

## aike's answer on levels (2026-12-13)
"The coordinator is the one that will establish the criteria sections, and the OSPGE or the company supervisor is the one that fills those areas when there is a job opening that they want to post."
- The **coordinator** sets the areas and questions.
- The required **levels are set per posting** (job opening), not once per company. The OSPGE or the **company supervisor** fills them in when they post.
- **Open, ask aike in the next session, one at a time:**
  1. Company supervisors (`hte`) cannot create postings today, since postings belong to the OSPGE (`requireCompanyStaff`). Should a supervisor post openings themselves, or only fill in the levels on a posting the OSPGE made?
  2. A posting is for one program or for all. If a posting is for several programs, whose areas does it show?
  3. What happens to the levels saved on the company form today (ASM-3)? Keep them as a fallback, or drop them once the postings carry levels?
  4. The ranking (ASM-4) then ranks **postings**, not companies. Top match 1-3 becomes the three best openings.
- Point 2 of the design below (one level per area name per company) is **replaced** by this answer. Rework the design before coding.

## aike's answer on the posting skills and the filter (2026-12-13, walkthrough function 6)
"The coordinator is the one who will make the presets … the company should be the one who puts in information."
- The coordinator's **areas are the presets** (for example Software Development, Database Management, Coding).
- On a posting, the OSPGE or the host company **picks areas from those presets** and writes **what each area means for this opening**, in its own words. For example, under Coding: "can write Python, Java or CSS". The coordinator does not write these details.
- These replace today's free skill tags on postings (`skill_tags`, typed freely by the OSPGE).
- ~~The student Companies page's skill filter lists the coordinator's areas.~~ **Changed by aike later the same day:** the Companies page has no skill dropdown; the student types a skill in the one search box (city, company name or skill), and the only dropdowns are allowance and setup. With ASM-6, the search should also match the area names and the posting's details per area.
- Built **with ASM-6**, not before. Open questions 1 to 4 above still stand (question 1 now reads: who fills these in, the OSPGE only or the company supervisor too).

## Design (draft, before aike's answer)
1. **Areas per program, stored with the questions.** Each program gets `skill_assessment.criteria.areas = [{ key, label }]`. This needs no new table and no migration.
   - A program with no `areas` uses today's six, so nothing breaks.
2. **An area is known by its name across the school.** The key is made from the name (for example "Software Development" becomes `software-development`). The six existing areas keep their keys (`software`, `data`, …).
   - BSIT and BSCS can both have "Software Development", and a company sets **one** level for it.
   - Renaming an area keeps its key, so the questions, results and company levels stay linked.
3. **The OSPGE company and posting forms** show every area used by any program, with one box each. An area that no program uses anymore drops off the form, and any level already saved for it is kept.
4. **Names come from the data, not the constant.** `CLUSTER_LABEL` is replaced by an `areaLabel(key)` built from the loaded areas, with today's labels as the fallback. This applies to the student Skill assessment and Companies pages and to the coordinator's student page.
5. **A new coordinator page, "Skill assessment"**, in the coordinator menu, for their own program only. The admin picks a program.
   - Areas: add one, rename one, or remove one. Removing an area also removes its questions, after a confirmation.
   - Questions: one row per question, with its area, and add, edit and remove.
   - Saving updates the program's `skill_assessment`. Results already taken stay as they are.
6. **Settings → Skill assessment** is replaced by a link to the new page, so there is one place to edit.
7. **Old results:** the scores are stored under area keys. A removed area still shows on an old result under its last name.

## Tasks
1. `lib/skill-areas.ts` with `slugKey`, `areasFor(assessment)`, `allAreas(assessments)` and `areaLabel`. Unit tests for the key, the defaults, renaming and two programs sharing an area.
2. `saveAssessment` checks lines against the program's own areas. A new action saves the areas. Both use `requireStaff` and `program_id === me.program_id` for a coordinator.
3. The coordinator page, the menu entry, and the Settings tab turned into a link.
4. Company and posting forms and actions (`companies-actions.ts`, `CompanyForm.tsx`, `postings/page.tsx`) use `allAreas`.
5. The labels on the student pages and the coordinator's student page.
6. `npm test`, `npm run build`, lint. Then a browser check as the BSIT coordinator: add an area and a question, and see them on the student page and on the OSPGE company form.

**Done means:** a coordinator adds an area and a question for their program. The student sees them in the assessment. The OSPGE can set that area's level on a company. Another program's assessment is unchanged.
