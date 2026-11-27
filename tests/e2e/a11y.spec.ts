// Accessibility (WCAG 2.2 A/AA, axe-core) and phone layout, for each role's main pages. Read-only.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { DEMO, signIn, type Role } from "./helpers";

const PAGES: Record<Role, string[]> = {
  student: ["/student", "/student/requirements", "/student/reports", "/student/endorsements", "/student/companies", "/student/assessment", "/student/evaluation", "/student/profile"],
  adviser: ["/faculty", `/faculty/students/${DEMO.gian}`, "/faculty/visits", "/faculty/announcements"],
  hte: ["/hte", `/hte/trainees/${DEMO.gian}`],
  coordinator: ["/coordinator", "/coordinator/students", "/coordinator/sections", `/coordinator/students/${DEMO.gian}`, "/coordinator/requirements", "/coordinator/endorsements", "/coordinator/reports", "/coordinator/export", "/coordinator/accounts", "/coordinator/audit"],
  ospge: ["/coordinator/companies", "/coordinator/moa", "/coordinator/postings"],
  admin: ["/coordinator/settings"],
};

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

          const sideways = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
          expect(sideways, "page scrolls sideways").toBeLessThanOrEqual(0);
          expect(errors, "script errors on the page").toEqual([]);
        });
      }
    });
  }
}
