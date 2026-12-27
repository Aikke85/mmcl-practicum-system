// Coordinator dashboard that points to work (concern 4, 2026-11-24): each count card is a link, and the
// list it opens shows the same number. Read-only: nothing here writes to the database.
import { expect, test, type Page } from "@playwright/test";
import { signIn } from "./helpers";

/** The number in a list page's card title, e.g. "Students (4)" or "Documents waiting for review (1)". */
async function titleCount(page: Page, title: RegExp) {
  const text = await page.getByRole("heading", { name: title }).first().textContent();
  return Number(/\((\d+)\)/.exec(text ?? "")?.[1]);
}

test.describe("coordinator dashboard", () => {
  test.beforeEach(async ({ page }) => signIn(page, "coordinator"));

  const cards = [
    { label: "Students this term", href: "/coordinator/students", title: /^Students \(/ },
    { label: "With a company", href: "/coordinator/students?company=with", title: /^Students \(/ },
    { label: "Documents to review", href: "/coordinator/requirements", title: /^Documents waiting for review/ },
    { label: "Completed", href: "/coordinator/students?status=completed", title: /^Students \(/ },
  ];

  for (const c of cards) {
    test(`"${c.label}" links to a list with the same count`, async ({ page }) => {
      await page.goto("/coordinator");
      // The card's name is its label plus the number ("Completed" alone is the status-bar link).
      const card = page.getByRole("link", { name: new RegExp(`^${c.label}\\s*\\d`) });
      await expect(card).toHaveAttribute("href", c.href);
      const shown = Number(/\d+/.exec((await card.innerText()).replace(c.label, ""))?.[0]);
      await card.click();
      await page.waitForURL((u) => u.pathname + u.search === c.href);
      expect(await titleCount(page, c.title)).toBe(shown);
    });
  }

  test("placed per company adds up to the With a company count, and each company opens its students", async ({ page }) => {
    await page.goto("/coordinator");
    const withCompany = Number(/\d+/.exec((await page.getByRole("link", { name: /^With a company/ }).innerText()).replace("With a company", ""))?.[0]);
    const rows = page.locator("li", { has: page.locator('a[href^="/coordinator/students?company=with&q="]') });
    const counts = (await rows.locator("span").allInnerTexts()).map((t) => Number(/\d+/.exec(t)?.[0]));
    expect(counts.reduce((a, b) => a + b, 0)).toBe(withCompany);
    if (counts.length === 0) return;
    await rows.first().locator("a").click();
    await page.waitForURL(/company=with&q=/);
    expect(await titleCount(page, /^Students \(/)).toBe(counts[0]);
  });
});
