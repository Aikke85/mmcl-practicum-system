// Package 8 part 1, role review gaps (2026-12-07): PRE-10 location search, DUR-20 adviser forms,
// DUR-21 section column, DUR-22 supervisor announcements (all or one).
// Synthetic names start with E2E-RG-; afterAll deletes the announcements, notifications and adviser forms
// this run made (audit_log rows stay: it refuses deletes).
import path from "node:path";
import { expect, test } from "@playwright/test";
import { DEMO, db, makePdf, signIn, submit } from "./helpers";

const RUN = `E2E-RG-${Date.now().toString(36)}`;
const FILES = path.resolve(__dirname, "..", "..", "test-results", "role-gaps");

async function studentOf(placementId: string) {
  const { data: p } = await db.from("placement").select("student_id, section_id").eq("placement_id", placementId).single();
  const { data: s } = await db.from("student").select("user_id").eq("student_id", p!.student_id).single();
  const { data: u } = await db.from("users").select("user_id, name").eq("user_id", s!.user_id).single();
  return { userId: u!.user_id as string, name: u!.name as string, sectionId: (p!.section_id as string | null) ?? null };
}

test.describe.configure({ mode: "serial" });

test.afterAll(async () => {
  await db.from("notification").delete().like("title", `%${RUN}%`);
  await db.from("announcement").delete().like("title", `%${RUN}%`);
  const { data: forms } = await db.from("adviser_form").select("form_id, file_path").like("name", `${RUN}%`);
  for (const f of forms ?? []) {
    await db.storage.from("documents").remove([f.file_path as string]);
    await db.from("adviser_form").delete().eq("form_id", f.form_id);
  }
});

test("DUR-21: the adviser's student list shows each advisee's section", async ({ page }) => {
  const gian = await studentOf(DEMO.gian);
  const section = gian.sectionId ? ((await db.from("section").select("name").eq("section_id", gian.sectionId).single()).data!.name as string) : "—";
  await signIn(page, "adviser");
  await page.goto("/faculty");
  // The header row is hidden when the table turns into cards (narrow column); each card then labels the cell "Section" in CSS.
  await expect(page.locator("th", { hasText: /^Section$/ })).toHaveCount(1);
  const row = page.getByRole("row").filter({ has: page.getByRole("link", { name: `Open ${gian.name}` }) });
  await expect(row.getByRole("cell").nth(1)).toHaveText(section);
});

test("DUR-22: the supervisor announces to all trainees, then to one; only they receive it", async ({ page }) => {
  const gian = await studentOf(DEMO.gian);
  const carlo = await studentOf(DEMO.carlo); // another company's trainee
  page.on("dialog", (d) => d.accept());
  await signIn(page, "hte");
  await page.goto("/hte");
  await page.getByRole("link", { name: "Announcements" }).first().click();
  await expect(page).toHaveURL(/\/hte\/announcements/);

  // To all
  await page.getByLabel("To").selectOption("all");
  await page.getByLabel("Title").fill(`${RUN} all`);
  const all = await submit(page, page.getByRole("button", { name: "Send" }));
  expect(all.error, `server said: ${all.error}`).toBeNull();
  const sentAll = (await db.from("announcement").select("recipients, audience").eq("title", `${RUN} all`).single()).data!;
  expect(sentAll.audience).toBe("trainees");
  expect(sentAll.recipients).toContain(gian.userId);
  expect(sentAll.recipients).not.toContain(carlo.userId);
  expect(all.ok).toBe(`Sent to ${sentAll.recipients.length} trainee${sentAll.recipients.length === 1 ? "" : "s"}.`);

  // To one
  await page.getByLabel("To").selectOption(DEMO.gian);
  await page.getByLabel("Title").fill(`${RUN} one`);
  const one = await submit(page, page.getByRole("button", { name: "Send" }));
  expect(one.error, `server said: ${one.error}`).toBeNull();
  expect(one.ok).toBe(`Sent to ${gian.name}.`);
  const sentOne = (await db.from("announcement").select("recipients, audience").eq("title", `${RUN} one`).single()).data!;
  expect(sentOne.audience).toBe("trainee");
  expect(sentOne.recipients).toEqual([gian.userId]);

  // Another company's trainee is not offered (the server action refuses it too: postTraineeAnnouncement)
  await expect(page.getByLabel("To").locator(`option[value="${DEMO.carlo}"]`)).toHaveCount(0);

  // The trainee sees both
  await signIn(page, "student");
  await page.goto("/student/updates"); // notices moved off Home into the bell and Updates (aike 2026-12-12)
  await expect(page.getByText(`${RUN} all`).first()).toBeVisible();
  await expect(page.getByText(`${RUN} one`).first()).toBeVisible();
});

test("PRE-10: typing a city in the Companies search shows only companies there", async ({ page }) => {
  await signIn(page, "student");
  await page.goto("/student/companies");
  const list = page.getByRole("region", { name: "Partner companies" });
  const { data: rows } = await db.from("hte_company").select("name, city, address, industry, description").not("city", "is", null);
  // Two companies the student can see, in different cities, where the second says nothing about the first's city.
  const visible = [];
  for (const r of rows ?? []) if (await list.getByText(r.name as string, { exact: true }).count()) visible.push(r);
  const a = visible[0];
  const city = (a?.city as string | undefined)?.trim() ?? "";
  const b = visible.find((r) => ![r.name, r.city, r.address, r.industry, r.description].some((v) => String(v ?? "").toLowerCase().includes(city.toLowerCase())));
  test.skip(!a || !b || !city, "Needs two visible partner companies in different cities in the demo data.");

  await page.getByLabel("Search companies").fill(city.toUpperCase()); // case doesn't matter
  await page.getByRole("button", { name: "Filter" }).click();
  await expect(page).toHaveURL(/[?&]q=/);
  // Once searched, the box lists postings, then matching companies with nothing posted (aike, 2026-12-13).
  const found = page.getByRole("region", { name: "Internship postings" });
  await expect(found).toContainText(a!.name as string);
  await expect(found).not.toContainText(b!.name as string);

  await page.getByRole("link", { name: "Clear all" }).click();
  await expect(list.getByText(b!.name as string, { exact: true })).toBeVisible();
});

test("PRE-5: Companies with openings swaps the list for postings; Clear all brings the companies back", async ({ page }) => {
  await signIn(page, "student");
  await page.goto("/student/companies");
  await expect(page.getByRole("region", { name: "Partner companies" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Internship postings" })).toHaveCount(0); // no second postings list below
  await page.getByRole("link", { name: "Companies with openings" }).click();
  await expect(page).toHaveURL(/[?&]openings=1/);
  await expect(page.getByRole("region", { name: "Internship postings" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Partner companies" })).toHaveCount(0);
  await expect(page.getByText(/no opening/i)).toHaveCount(0); // silent about companies with nothing posted
  await page.getByRole("link", { name: "Clear all" }).click();
  await expect(page.getByRole("region", { name: "Partner companies" })).toBeVisible();
});

test("DUR-20: the admin uploads an adviser form; the adviser downloads it from Forms; students can't", async ({ page }) => {
  page.on("dialog", (d) => d.accept());
  const name = `${RUN} visit report`;
  await signIn(page, "admin");
  await page.goto("/coordinator/settings?tab=adviser-forms");
  const add = page.locator("form").filter({ hasText: "Add an adviser form" });
  await add.getByLabel("Form name").fill(name);
  await add.getByLabel("File").setInputFiles(makePdf(FILES, "adviser-form.pdf", "Adviser form E2E"));
  const r = await submit(page, add.getByRole("button", { name: "Add form" }));
  expect(r.error, `server said: ${r.error}`).toBeNull();
  expect(r.ok).toBe(`Adviser form "${name}" added.`);
  const formId = (await db.from("adviser_form").select("form_id").eq("name", name).single()).data!.form_id as string;

  // Adviser: Forms from the menu, the two lists apart, and the download works
  await signIn(page, "adviser");
  await page.goto("/faculty");
  await page.getByRole("link", { name: "Forms", exact: true }).first().click();
  await expect(page).toHaveURL(/\/faculty\/forms/);
  await expect(page.getByRole("heading", { name: "Your forms" })).toBeVisible();
  await expect(page.getByText(name)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Your students' forms" })).toBeVisible();
  const file = await page.request.get(`/api/adviser-forms/${formId}`);
  expect(file.status()).toBe(200);
  expect((await file.body()).subarray(0, 5).toString()).toBe("%PDF-");

  // Students and company supervisors are refused
  await signIn(page, "student");
  expect((await page.request.get(`/api/adviser-forms/${formId}`)).status()).toBe(403);
  await signIn(page, "hte");
  expect((await page.request.get(`/api/adviser-forms/${formId}`)).status()).toBe(403);
});
