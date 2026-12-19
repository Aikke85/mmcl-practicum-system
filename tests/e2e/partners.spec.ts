// The coordinator's read-only Partner companies page (/coordinator/partners, 2026-11-21). The OSPGE
// owns companies and MOAs; this page only shows them. Read-only: the tests write nothing.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { db, signIn } from "./helpers";

test.describe("coordinator Partner companies", () => {
  test.beforeEach(async ({ page }) => signIn(page, "coordinator"));

  test("lists companies with an active MOA by default, with no edit controls", async ({ page }) => {
    await page.goto("/coordinator/partners");
    const table = page.getByRole("region", { name: "Partner companies" });
    await expect(table.locator("thead th")).toHaveText(["Company", "Industry", "City", "Memorandum of Agreement", "Signed", "Expires"]);
    await expect(page.getByRole("link", { name: /^Active agreement \(\d+\)$/ })).toHaveAttribute("aria-current", "page");
    // Every row shown is "Agreement active", and nothing on the page edits.
    const pills = table.locator("tbody tr td:nth-child(4)");
    const n = await pills.count();
    for (let i = 0; i < n; i++) await expect(pills.nth(i)).toHaveText("Agreement active");
    await expect(page.locator("main form:not([role=search])")).toHaveCount(0); // the search box only reads
    await expect(page.getByText(/Details \/ edit|Edit \/ renew/)).toHaveCount(0);
  });

  test("the All filter shows every company in the database", async ({ page }) => {
    const { count } = await db.from("hte_company").select("hte_id", { count: "exact", head: true });
    await page.goto("/coordinator/partners?show=all");
    await expect(page.getByRole("link", { name: `All (${count})` })).toHaveAttribute("aria-current", "page");
    // Page by page (25 each), every company appears once.
    const names: string[] = [];
    for (let n = 1; n <= Math.ceil(count! / 25); n++) {
      await page.goto(`/coordinator/partners?show=all&page=${n}`);
      names.push(...(await page.getByRole("region", { name: "Partner companies" }).locator("tbody tr td:first-child p:first-child").allInnerTexts()));
    }
    expect(names).toHaveLength(count!);
    expect(new Set(names).size).toBe(count!);
  });

  test("the menu links to it, and the OSPGE edit pages stay closed", async ({ page }) => {
    await page.goto("/coordinator");
    await expect(page.getByRole("link", { name: "Partner companies" }).first()).toHaveAttribute("href", "/coordinator/partners");
    await page.goto("/coordinator/companies");
    await page.waitForLoadState("networkidle");
    expect(new URL(page.url()).pathname).not.toBe("/coordinator/companies");
  });
});

for (const role of ["student", "hte", "ospge"] as const) {
  test(`${role} is refused the coordinator Partner companies page`, async ({ page }) => {
    await signIn(page, role);
    await page.goto("/coordinator/partners");
    await page.waitForLoadState("networkidle");
    expect(new URL(page.url()).pathname).not.toBe("/coordinator/partners");
  });
}

for (const viewport of [
  { name: "desktop", width: 1440, height: 900 },
  { name: "phone", width: 390, height: 844 },
]) {
  test.describe(`Partner companies on ${viewport.name}`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });
    test("passes axe and does not scroll sideways", async ({ page }) => {
      await signIn(page, "coordinator");
      await page.goto("/coordinator/partners?show=all");
      await page.waitForLoadState("networkidle");
      const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      expect(result.violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes[0]?.target.join(" ")}`)).toEqual([]);
      const sideways = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(sideways, "page scrolls sideways").toBeLessThanOrEqual(0);
    });
  });
}
