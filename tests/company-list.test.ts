// Partner company list upload (DUR-14): reading the CSV and the preview's verdicts. Synthetic data only.
import { test } from "node:test";
import assert from "node:assert/strict";

const { COMPANY_TEMPLATE_CSV, checkCompanyList, countCompanies, readCompanyList } = await import("../lib/company-list.ts");

const TODAY = "2026-12-19";
const HEAD = "company_name,nature_of_engagement,moa_expiry_date";
type Existing = Parameters<typeof checkCompanyList>[1][number];
const known = (over: Partial<Existing> = {}): Existing => ({
  id: "c1",
  name: "Sample One",
  moa: { id: "m1", status: "active", date_signed: null, expiry_date: "2027-01-01" },
  fields: { city: "Cabuyao", skill_tags: [] },
  ...over,
});
const check = (lines: string, existing: Existing[] = [], head = HEAD) => checkCompanyList(readCompanyList(`${head}\n${lines}`).rows, existing, TODAY);

test("company list: the template reads cleanly and every sample row is new", () => {
  const { rows, error } = readCompanyList(COMPANY_TEMPLATE_CSV);
  assert.equal(error, null);
  const out = checkCompanyList(rows, [], TODAY);
  assert.deepEqual(out.map((r) => r.verdict), ["new", "new"]);
  assert.deepEqual(out[0].fields?.skill_tags, ["web", "sql"]);
  assert.equal(out[0].fields?.lat, 14.2471);
  assert.deepEqual(out[1].moa, { id: null, expiry_date: null });
  assert.equal(out[1].name, "Sample Foods, Inc.");
});

test("company list: missing columns, an empty file and too many rows are refused", () => {
  assert.match(readCompanyList("company_name\nA").error ?? "", /Missing: nature_of_engagement, moa_expiry_date/);
  assert.match(readCompanyList("").error ?? "", /empty/);
  assert.match(readCompanyList(HEAD).error ?? "", /no companies/);
  assert.match(readCompanyList(`${HEAD}\n${"A,Internship,2027-01-01\n".repeat(501)}`).error ?? "", /up to 500/);
});

test("company list: only partners with Internship are added", () => {
  const out = check('A,"Research, Internship",2027-01-01\nB,Accredited Hospital,2027-01-01');
  assert.deepEqual(out.map((r) => r.verdict), ["new", "not_internship"]);
});

test("company list: a past expiry is still added, and says students will not see it", () => {
  const [row] = check("A,Internship,2026-12-18");
  assert.equal(row.verdict, "new");
  assert.match(row.reason, /expired/);
  assert.equal(check("A,Internship,2026-12-19")[0].reason, "");
});

test("company list: bad rows are errors with a reason", () => {
  const head = `${HEAD},latitude,longitude,contact_email,slots`;
  const reason = (line: string) => {
    const [r] = check(line, [], head);
    assert.equal(r.verdict, "invalid", line);
    return r.reason;
  };
  assert.match(reason(",Internship,2027-01-01,,,,"), /Missing company_name/);
  assert.match(reason("A,Internship,,,,,"), /Missing moa_expiry_date/);
  assert.match(reason("A,Internship,3/14/2027,,,,"), /like 2027-03-14/);
  assert.match(reason("A,Internship,2027-02-30,,,,"), /like 2027-03-14/);
  assert.match(reason("A,Internship,2027-01-01,14.2,,,"), /both/);
  assert.match(reason("A,Internship,2027-01-01,abc,121,,"), /latitude must be a number/);
  assert.match(reason("A,Internship,2027-01-01,,,nobody,"), /email/);
  assert.match(reason("A,Internship,2027-01-01,,,,-1"), /Slots/);
  assert.match(reason(`${"x".repeat(201)},Internship,2027-01-01,,,,`), /200 characters/);
  assert.match(reason("Pi\uFFFDa,Internship,2027-01-01,,,,"), /CSV UTF-8/);
});

test("company list: the same name twice, in any case or spacing, is a duplicate", () => {
  assert.deepEqual(check("Sample  Two,Internship,2027-01-01\nsample two,Internship,2028-01-01").map((r) => r.verdict), ["new", "duplicate"]);
});

test("company list: uploading the same list again changes nothing", () => {
  const [row] = check("SAMPLE one,Internship,2027-01-01", [known()]);
  assert.equal(row.verdict, "unchanged");
  assert.equal(row.companyId, "c1");
  const noExpiry = known({ moa: { id: "m1", status: "active", date_signed: null, expiry_date: null } });
  assert.equal(check("Sample One,Internship,upon TERMINATION", [noExpiry])[0].verdict, "unchanged");
});

test("company list: a later date renews the MOA; an earlier one never replaces it", () => {
  const [later] = check("Sample One,Internship,2029-01-01", [known()]);
  assert.equal(later.verdict, "updated");
  assert.deepEqual(later.moa, { id: "m1", expiry_date: "2029-01-01" });
  const [earlier] = check("Sample One,Internship,2026-01-01", [known()]);
  assert.equal(earlier.verdict, "unchanged");
  assert.match(earlier.reason, /was kept/);
  const [dated] = check("Sample One,Internship,2029-01-01", [known({ moa: { id: "m1", status: "active", date_signed: null, expiry_date: null } })]);
  assert.equal(dated.verdict, "unchanged");
});

test("company list: a company without an MOA gets one, and a pending MOA becomes active", () => {
  assert.deepEqual(check("Sample One,Internship,2029-01-01", [known({ moa: null })])[0].moa, { id: null, expiry_date: "2029-01-01" });
  const pending = known({ moa: { id: "m1", status: "pending", date_signed: "2026-06-01", expiry_date: null } });
  assert.match(check("Sample One,Internship,2029-01-01", [pending])[0].reason, /pending → active/);
  assert.equal(check("Sample One,Internship,2026-01-01", [pending])[0].verdict, "invalid");
});

test("company list: blank cells never erase; filled cells update only what differs", () => {
  const head = `${HEAD},city,industry`;
  assert.equal(check("Sample One,Internship,2027-01-01,,", [known()], head)[0].verdict, "unchanged");
  const [row] = check("Sample One,Internship,2027-01-01,Cabuyao,Food", [known()], head);
  assert.deepEqual(row.fields, { industry: "Food" });
  assert.equal(row.moa, null);
  assert.equal(countCompanies([row]).updated, 1);
});
