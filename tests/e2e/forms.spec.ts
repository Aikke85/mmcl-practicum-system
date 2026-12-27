// GOV.UK validation pattern on the converted forms: when the server can't save, the page shows an
// error summary (focused, page title starts "Error:"), a message next to each field, and keeps what
// was typed. Every case here is refused by design, so nothing is saved.
import { expect, test, type Page } from "@playwright/test";
import { db, DEMO, signIn } from "./helpers";

async function expectErrorPattern(page: Page, formId: string, field: string, message: RegExp) {
  const summary = page.locator(`#${formId} [role=alert]`).first();
  await expect(summary).toBeVisible();
  await expect(summary).toContainText("There is a problem");
  await expect(summary).toBeFocused();
  await expect.poll(() => page.title()).toMatch(/^Error: /);
  await expect(page.locator(`#${formId}-${field}-error`)).toContainText(message);
  await expect(page.locator(`#${formId}-${field}`)).toHaveAttribute("aria-invalid", "true");
  // The summary links to the field
  await expect(summary.locator(`a[href="#${formId}-${field}"]`)).toHaveCount(1);
}

test.describe("student forms", () => {
  test.beforeEach(async ({ page }) => signIn(page, "student"));

  test("time record: missing times are shown next to the field; the date is kept", async ({ page }) => {
    const before = (await db.from("dtr").select("dtr_id", { count: "exact", head: true }).eq("placement_id", DEMO.gian)).count;
    await page.goto("/student/reports");
    await page.fill("#dtr-date", "2026-09-04");
    await page.fill("#dtr-time_in", "");
    await page.fill("#dtr-time_out", "");
    await page.locator("#dtr button[type=submit]").click();
    await expectErrorPattern(page, "dtr", "time_in", /Enter time in and time out/);
    await expect(page.locator("#dtr-date")).toHaveValue("2026-09-04");
    const after = (await db.from("dtr").select("dtr_id", { count: "exact", head: true }).eq("placement_id", DEMO.gian)).count;
    expect(after).toBe(before);
  });

  test("time record: time out before time in", async ({ page }) => {
    await page.goto("/student/reports");
    await page.fill("#dtr-date", "2026-09-04");
    await page.fill("#dtr-time_in", "17:00");
    await page.fill("#dtr-time_out", "08:00");
    await page.locator("#dtr button[type=submit]").click();
    await expectErrorPattern(page, "dtr", "time_out", /later than time in/);
    await expect(page.locator("#dtr-time_in")).toHaveValue("17:00");
  });

  test("journal: a week the adviser closed is refused and the typed text stays", async ({ page }) => {
    const typed = "UAT-TEST: this text must still be in the box after the server refuses the save.";
    const before = (await db.from("daily_journal").select("content").eq("placement_id", DEMO.gian).eq("week_date", "2026-08-17").single()).data!.content;
    await page.goto("/student/reports");
    await page.fill("#journal-form-week_date", "2026-08-17");
    await page.fill("#journal-form-content", typed);
    await page.locator("#journal-form button[type=submit]").click();
    await expectErrorPattern(page, "journal-form", "week_date", /already acknowledged/);
    await expect(page.locator("#journal-form-content")).toHaveValue(typed);
    expect((await db.from("daily_journal").select("content").eq("placement_id", DEMO.gian).eq("week_date", "2026-08-17").single()).data!.content).toBe(before);
  });

  test("journal: too short", async ({ page }) => {
    await page.goto("/student/reports");
    await page.fill("#journal-form-content", "short");
    await page.locator("#journal-form button[type=submit]").click();
    await expectErrorPattern(page, "journal-form", "content", /at least a few sentences/);
    await expect(page.locator("#journal-form-content")).toHaveValue("short");
  });

  // PRE-14 (aike, 2026-12-13): Gian is placed, so new requests are greyed out until the coordinator opens them.
  // The empty-request check moved to proposal-proofs.spec, which opens them first.
  test("endorsement: a placed student's form is greyed out", async ({ page }) => {
    await page.goto("/student/endorsements");
    await page.locator("summary", { hasText: "Request another endorsement" }).click();
    await expect(page.getByText("new requests are closed")).toBeVisible();
    await expect(page.locator("#endorsement-form button[type=submit]")).toBeDisabled();
    await expect(page.locator("#endorsement-form [name=recipient_name]")).toBeDisabled();
  });
});

test("student documents: a task list, and uploading without a file is refused next to the picker", async ({ page }) => {
  await signIn(page, "student");
  await page.goto("/student/requirements");
  await expect(page.locator("main")).toContainText(/You have completed \d+ of \d+ documents/);
  // No pill-style tags and no uppercase statuses (GOV.UK task list research)
  const statuses = await page.locator("main li summary > span:last-child, main li > span:last-child").allInnerTexts();
  for (const s of statuses) expect(s, `status "${s}"`).toMatch(/^(Completed|For review|For revision|Cannot start yet|To submit)$/);
  // Open a row that can be uploaded, if there is one, and send it empty
  const form = page.locator("form[id^=upload-]").first();
  if (await page.locator("form[id^=upload-]").count()) {
    const id = await form.getAttribute("id");
    const row = page.locator("li", { has: form }).first();
    if ((await row.locator("details").first().getAttribute("open")) === null) await row.locator("summary").first().click();
    await form.locator("button[type=submit]").click();
    await expect(page.locator(`#${id} [role=alert]`)).toContainText("Choose the file to upload");
  }
});

test("supervisor: rejecting without a reason is refused next to the reason field", async ({ page }) => {
  await signIn(page, "hte");
  await page.goto(`/hte/trainees/${DEMO.gian}`);
  const form = page.locator("form[id^=journal-review-], form[id^=dtr-review-]").first();
  test.skip(!(await form.count()), "nothing is waiting for the supervisor in the demo data");
  const id = (await form.getAttribute("id"))!;
  await form.locator("button[name=decision][value=rejected]").click();
  await expectErrorPattern(page, id, "reason", /Enter a reason/);
});
