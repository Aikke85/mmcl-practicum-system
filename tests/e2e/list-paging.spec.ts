// Long company lists come in pages with a search (PLT-4, 2026-12-19). Read-only: the tests write nothing.
import { expect, test } from "@playwright/test";
import { db, signIn } from "./helpers";

for (const [role, path, nav, size] of [
  ["ospge", "/coordinator/companies", "Company pages", 25],
  ["ospge", "/coordinator/moa", "Memorandum of Agreement pages", 25],
  ["coordinator", "/coordinator/partners", "Partner company pages", 25],
  ["student", "/student/companies", "Company pages", 10],
  ["admin", "/coordinator/accounts", "Account pages", 25],
  ["admin", "/coordinator/students", "Student pages", 25],
] as const) {
  test(`${path}: Next, Previous and the search`, async ({ page }) => {
    await signIn(page, role);
    await page.goto(path);
    const pager = page.getByRole("navigation", { name: nav });
    await expect(pager).toContainText(`Showing 1–${size} of`);
    const rows = () => (role === "student" ? page.locator("details[id^=company-]") : page.locator("main tbody tr"));
    await expect(rows()).toHaveCount(size);
    const first = await rows().first().innerText();

    await pager.getByRole("link", { name: "Next" }).click();
    await expect(pager).toContainText(new RegExp(`Showing ${size + 1}–\\d+ of`)); // the second page may be the last
    expect(await rows().first().innerText()).not.toBe(first);
    await page.screenshot({ path: `${process.env.TEMP ?? "tour-shots"}/zz-page${path.replace(/\//g, "-")}.png` });
    await pager.getByRole("link", { name: "Previous" }).click();
    await expect(pager).toContainText(`Showing 1–${size} of`);

    await page.locator("main form[method=get] [name=q]").fill("no such company zzz");
    await page.locator("main form[method=get]").getByRole("button", { name: /Search|Filter/ }).click();
    await expect(pager).toHaveCount(0);
    await expect(rows()).toHaveCount(0);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${path}?page=2`);
    await expect(pager).toContainText(/2 of \d+/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
}

test("student: a company opened from the map is found on its own page of the list", async ({ page }) => {
  await signIn(page, "student");
  await page.goto("/student/companies?page=3");
  const id = (await page.locator("details[id^=company-]").nth(4).getAttribute("id"))!.replace("company-", "");
  const { data } = await db.from("hte_company").select("name").eq("hte_id", id).single();
  await page.goto(`/student/companies?open=${id}`);
  await expect(page.locator(`#company-${id}`)).toHaveAttribute("open", "");
  await expect(page.locator(`#company-${id}`)).toContainText(data!.name as string);
  await expect(page.getByRole("navigation", { name: "Company pages" })).toContainText("Showing 21–30 of");
});
