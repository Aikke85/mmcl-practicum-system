# Rate your company follows OVPAA-030K; Requirements uses both columns (2026-12-13)

Student walkthrough, function 8 (Requirements) and the forms aike supplied.

## Forms aike supplied (blank copies, 2026-12-13)
- OVPAA-016-01 Practicum Intent Form, Rev 02 (Nov 8, 2019): the IRR's 030A, renumbered.
- OVPAA-030B Practicum Confirmation and Acceptance, Rev 00 (May 10, 2016).
- OVPAA-030C Student Training Agreement and Liability Waiver, Rev 00 (May 10, 2016).
- OVPAA-030D Training Plan, Rev 00 (May 10, 2016). The file aike had kept a student's name and number in its form fields; Claude made a cleaned copy outside the project. Not stored in the repo.
- OVPAA-030K Student Evaluation on Practicum Host Company and Training, Rev 00 (May 13, 2016).

These show which form versions circulate now (matrix C-2 can be updated with them; not yet done). Program of origin not stated.

## Changes
- **Rate your company (DUR-18, PRE-13):** the 22 statements of 030K in its two parts, scale 5 to 1 plus NA, one comment box per part. NA is stored as null and left out of every average. The 6 placeholders are inactive, not deleted.
  - Migration `20261213190000_host_evaluation_030k.sql` (applied on aike's OK, 2026-12-13): `evaluation_criterion.section`, `hte_evaluation.section_comments`, the 22 statements.
  - Settings: each criterion can have a section heading.
  - Coordinator and adviser views list answers by part, with NA.
- **Requirements:** documents on the left; Blank forms and How it works on the right (stacked on a phone).

## Checks
- `npm run lint` 0 errors, `npm test` 160/160 (new: NA left out of averages, sections grouped), `npm run build` OK.
- Local build as Gian: both parts, 22 statements with NA, two comment boxes, no overflow. No rating was sent, so saving was not tried in the browser.

## Open
- (Done, aike 2026-12-13) The checklist item "Practicum Report (with HTE Evaluation Form OVPAA-030K)" is renamed "Practicum Report" in the database, since 030K is filled in online. The seed says so in its description.
- Blank forms (030B, 030C, 030D, new intent form) are not uploaded yet; uploading writes to the live database.
- Rate your company is narrow with an empty right side, like Requirements was.
