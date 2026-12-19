// Package 8 part 2, proofs from system-definition 4.7 (2026-12-07):
// DUR-14 the OSPGE renews an expired MOA and edits, then closes, a posting; PRE-5 the student finds
// the posting with the search and the skill filter. The student's Companies page is the check: it lists
// open postings only for companies whose latest MOA is active.
// Synthetic company E2E-RN-*; afterAll deletes its postings, MOAs and the company (audit_log rows stay).
import { expect, test, type Page } from "@playwright/test";
import { ACCOUNTS, db, signIn, submit } from "./helpers";

const RUN = `E2E-RN-${Date.now().toString(36)}`;
const COMPANY = `${RUN} Synthetic Labs`;
const TITLE = `${RUN} Data Intern`;
const TAG = `${RUN}-skill`;
let companyId = "";
let postingId = "";

test.describe.configure({ mode: "serial" });

async function auditedBy(action: string, entityId: string) {
  const { data } = await db.from("audit_log").select("actor_email").eq("action", action).eq("entity_id", entityId);
  return (data ?? []).map((r) => r.actor_email as string);
}

/** The student's postings list after a search typed into the page's own search box. */
async function studentSearch(page: Page, q: string) {
  await page.goto("/student/companies");
  const box = page.locator("form[action='/student/companies'] [name=q]").first();
  await box.fill(q);
  await Promise.all([page.waitForURL((u) => u.searchParams.get("q") === q), box.press("Enter")]);
  await page.waitForLoadState("networkidle");
  return page.locator("section[aria-labelledby=postings]");
}

test.beforeAll(async () => {
  const company = await db.from("hte_company").insert({ name: COMPANY, address: "Synthetic test address", city: "Calamba" }).select("hte_id").single();
  expect(company.error?.message ?? null).toBeNull();
  companyId = company.data!.hte_id as string;
  // An MOA that ran out last year: the company is shown as expired, so students don't see its postings.
  const moa = await db.from("moa").insert({ hte_id: companyId, status: "active", date_signed: "2023-01-10", expiry_date: "2025-01-10" });
  expect(moa.error?.message ?? null).toBeNull();
  const posting = await db
    .from("internship_posting")
    .insert({ hte_id: companyId, title: TITLE, description: "Synthetic posting for a test", skill_tags: [TAG], ojt_type: "remote", status: "open", program_id: null, competency_requirements: {} })
    .select("posting_id")
    .single();
  expect(posting.error?.message ?? null).toBeNull();
  postingId = posting.data!.posting_id as string;
});

test.afterAll(async () => {
  if (!companyId) return;
  await db.from("internship_posting").delete().eq("hte_id", companyId);
  await db.from("moa").delete().eq("hte_id", companyId);
  await db.from("hte_company").delete().eq("hte_id", companyId);
});

test("DUR-14 and PRE-5: the OSPGE renews the MOA, and the student then finds the posting by search and skill", async ({ page }) => {
  await signIn(page, "student");
  await expect((await studentSearch(page, RUN)).getByText(TITLE)).toHaveCount(0);

  await signIn(page, "ospge");
  await page.goto("/coordinator/moa");
  const form = page.locator("form:visible").filter({ has: page.getByRole("button", { name: "Add Memorandum of Agreement" }) });
  await form.locator("[name=hte_id]").selectOption(companyId);
  await form.locator("[name=status]").selectOption("active");
  await form.locator("[name=date_signed]").fill("2026-01-15");
  await form.locator("[name=expiry_date]").fill("2029-01-15");
  await form.locator("[name=notes]").fill(`${RUN} renewal`);
  const saved = await submit(page, form.getByRole("button", { name: "Add Memorandum of Agreement" }));
  expect(saved.error, `server said: ${saved.error}`).toBeNull();
  expect(saved.ok).toBe("Memorandum of Agreement saved.");
  const { data: moas } = await db.from("moa").select("moa_id, date_signed, expiry_date, status").eq("hte_id", companyId).order("date_signed");
  expect(moas!.map((m) => [m.date_signed, m.expiry_date, m.status])).toEqual([
    ["2023-01-10", "2025-01-10", "active"],
    ["2026-01-15", "2029-01-15", "active"],
  ]);
  expect(await auditedBy("moa.create", moas![1].moa_id as string)).toEqual([ACCOUNTS.ospge]);

  // PRE-5: the renewed company's posting is found by its title and by its skill; another word finds nothing.
  await signIn(page, "student");
  const found = await studentSearch(page, RUN);
  await expect(found.getByText(TITLE)).toBeVisible();
  await found.getByLabel("Skill").selectOption(TAG);
  await Promise.all([page.waitForURL((u) => u.searchParams.get("tag") === TAG), found.getByRole("button", { name: "Filter" }).click()]);
  await expect(page.locator("section[aria-labelledby=postings]").getByText(TITLE)).toBeVisible();
  expect(new URL(page.url()).searchParams.get("q")).toBe(RUN); // the search is kept with the filter
  await expect((await studentSearch(page, `${RUN}-nothing-matches`)).getByText(TITLE)).toHaveCount(0);
});

test("DUR-14: the OSPGE edits the posting, then closes it, and the student no longer sees it", async ({ page }) => {
  await signIn(page, "ospge");
  const editForm = async () => {
    await page.goto("/coordinator/postings");
    const row = page.getByRole("row").filter({ hasText: TITLE });
    await row.locator("summary", { hasText: "Edit" }).click();
    return row.locator("form");
  };

  let form = await editForm();
  await form.locator("[name=slots]").fill("3");
  const edited = await submit(page, form.getByRole("button", { name: "Save posting" }));
  expect(edited.error, `server said: ${edited.error}`).toBeNull();
  let saved = (await db.from("internship_posting").select("slots, status").eq("posting_id", postingId).single()).data!;
  expect(saved).toEqual({ slots: 3, status: "open" });

  form = await editForm();
  await form.locator("[name=status]").selectOption("closed");
  const closed = await submit(page, form.getByRole("button", { name: "Save posting" }));
  expect(closed.error, `server said: ${closed.error}`).toBeNull();
  saved = (await db.from("internship_posting").select("slots, status").eq("posting_id", postingId).single()).data!;
  expect(saved).toEqual({ slots: 3, status: "closed" });
  expect(await auditedBy("posting.update", postingId)).toEqual([ACCOUNTS.ospge, ACCOUNTS.ospge]);

  await signIn(page, "student");
  await expect((await studentSearch(page, RUN)).getByText(TITLE)).toHaveCount(0);
});
