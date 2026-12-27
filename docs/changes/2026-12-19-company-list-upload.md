# Partner companies from a CSV list (2026-12-19, DUR-14)

- **Why:** the OSPGE keeps its partners in one list. Typing about 200 companies and MOAs by hand would be slow and error-prone. aike agreed to this upload (told to Claude by the group, 2026-12-19).
- **Where:** Companies, then "Upload a list" (`/coordinator/companies/upload`). OSPGE staff and administrators only.
- **File:** `company_name`, `nature_of_engagement` and `moa_expiry_date` are required, the same three columns as the OSPGE's own list. Dates are written 2027-03-14, or "Upon termination" for no expiry. Address, city, map position, contact, slots, skills, industry and description are optional. The page has a template.
- **Rules (working choices, not OSPGE policy):**
  - A preview comes first and saves nothing. Saving checks every row again.
  - Only partners whose engagement includes "Internship" are added. The others are shown in the preview and left out.
  - Companies match by name, ignoring capitals and extra spaces. The same list twice makes no duplicates.
  - Nothing is deleted, and a blank cell erases nothing.
  - A later date renews the recorded MOA and a pending MOA becomes active. An earlier date never replaces a later one; the preview says so.
  - A past date is saved, and students don't see that company.
  - Each save is one audit log entry with the names added and the changes.
- **Real company names:** aike allowed the OSPGE's real partner names in the system (2026-12-19), an exception to decision A5's synthetic-data rule. It covers company names and MOA dates only, not contact persons or students. The list itself is not in the repository.
- **Checked:** `company-list.test.ts` 10/10, `company-upload.spec.ts` 4/4 (preview saves nothing, save, re-upload, editing from the rows, coordinator and student refused). The OSPGE's list previewed as 197 for internships and 14 not, with no errors.
- **Browser used:** Brave. Edge 159.0.4402.72 exits at once when started by the tests on this PC (cause not found).
- **Loaded:** 197 companies with their MOAs on 2026-12-19, after a backup (11 companies before, 208 after). They are on the live site, which uses the same database. 7 have an MOA that had already expired, so students see 190 of them.
- **Lighter pages:** with 208 companies the MOA page was 13 MB and the Companies page 5.4 MB, because every row carried a hidden edit form. A form is now built when its row is opened (`components/ui/LazyDetails.tsx`): 0.4 MB and 0.6 MB.
- **Known:** `renewal-proofs.spec.ts` test 1 fails after its renewal checks pass, because it uses the "Skill" dropdown that commit `e6d5b2f` removed from the student's Companies page. The test is outdated; not changed here.
