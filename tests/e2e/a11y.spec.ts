// Accessibility (WCAG 2.2 A/AA, axe-core) and phone layout, for every menu page of every role (PLT-1). Read-only.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { DEMO, signIn, type Role } from "./helpers";

const COORDINATOR = [
  "/coordinator", "/coordinator/students", "/coordinator/sections", `/coordinator/students/${DEMO.gian}`, "/coordinator/endorsements", "/coordinator/requirements",
  "/coordinator/grades", "/coordinator/faculty", "/coordinator/partners", "/coordinator/notifications", "/coordinator/export", "/coordinator/reports",
  "/coordinator/accounts", "/coordinator/access", "/coordinator/checklist", "/coordinator/audit", "/profile", "/faq",
];
const OSPGE = ["/coordinator/moa", "/coordinator/companies", "/coordinator/companies/ratings", "/coordinator/postings", "/profile", "/faq"];
// Admin: the coordinator menu without Partners and Checklist, plus the OSPGE pages and every Settings tab.
const ADMIN = [
  ...COORDINATOR.filter((p) => p !== "/coordinator/partners" && p !== "/coordinator/checklist"),
  ...OSPGE.filter((p) => p.startsWith("/coordinator/")),
  ...["programs", "checklist", "adviser-forms", "evaluation", "assessment"].map((t) => `/coordinator/settings?tab=${t}`),
];

const PAGES: Record<Role, string[]> = {
  student: ["/student", "/student/requirements", "/student/reports", "/student/endorsements", "/student/companies", "/student/assessment", "/student/evaluation", "/student/profile", "/faq"],
  adviser: ["/faculty", `/faculty/students/${DEMO.gian}`, "/faculty/visits", "/faculty/announcements", "/faculty/forms", "/profile", "/faq"],
  hte: ["/hte", `/hte/trainees/${DEMO.gian}`, "/hte/announcements", "/profile", "/faq"],
  coordinator: COORDINATOR,
  ospge: OSPGE,
  admin: ADMIN,
};

const pathOnly = (href: string) => new URL(href, "http://x").pathname;
const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

for (const viewport of [
  { name: "desktop", width: 1440, height: 900 },
  { name: "phone", width: 390, height: 844 },
]) {
  for (const [role, paths] of Object.entries(PAGES) as [Role, string[]][]) {
    test.describe(`${role} on ${viewport.name}`, () => {
      test.use({ viewport: { width: viewport.width, height: viewport.height } });
      test.beforeEach(async ({ page }) => signIn(page, role));

      for (const path of paths) {
        test(path.replace(DEMO.gian, "[Gian]"), async ({ page }) => {
          const errors: string[] = [];
          page.on("pageerror", (e) => errors.push(e.message));
          await page.goto(path);
          await page.waitForLoadState("networkidle");

          const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
          const summary = result.violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes[0]?.target.join(" ")}`);
          expect(summary, "axe WCAG 2.2 AA violations").toEqual([]);

          expect(await sideways(page), "page scrolls sideways").toBeLessThanOrEqual(0);
          expect(errors, "script errors on the page").toEqual([]);
        });
      }

      if (viewport.name === "desktop") {
        // Guard: a menu item added later fails here until its page is in PAGES.
        test(`${role} menu: every link is checked`, async ({ page }) => {
          const hrefs = await page.locator('aside nav[aria-label="Main"] a[href]').evaluateAll((as) => as.map((a) => a.getAttribute("href") ?? ""));
          expect(hrefs.length, "menu links found").toBeGreaterThan(0);
          const checked = new Set(paths.map(pathOnly));
          expect(hrefs.map(pathOnly).filter((h) => !checked.has(h)), "menu pages not in PAGES").toEqual([]);
        });
      } else {
        test(`${role} phone menu opens without sideways scroll`, async ({ page }) => {
          await page.getByRole("button", { name: "More", exact: true }).click();
          const sheet = page.getByRole("dialog", { name: "Menu" });
          await expect(sheet).toBeVisible();
          const links = sheet.locator("a[href]");
          expect(await links.count(), "menu links in the sheet").toBeGreaterThan(0);
          for (const link of await links.all()) await expect(link).toBeVisible();
          expect(await sideways(page), "page scrolls sideways with the menu open").toBeLessThanOrEqual(0);
        });
      }
    });
  }
}

// Print: the coordinator's report table must fit a landscape A4 page (about 1000 CSS px wide after margins) instead of being cut off.
test.describe("coordinator Reports print", () => {
  test.use({ viewport: { width: 1000, height: 700 } });
  test("report table fits the printed page", async ({ page }) => {
    await signIn(page, "coordinator");
    await page.goto("/coordinator/reports");
    await page.waitForLoadState("networkidle");
    await page.emulateMedia({ media: "print" });
    const region = page.getByRole("region", { name: "Report table" });
    const overflow = await region.evaluate((r) => r.scrollWidth - r.clientWidth);
    expect(overflow, "report table wider than the page when printed").toBeLessThanOrEqual(0);
  });
});
