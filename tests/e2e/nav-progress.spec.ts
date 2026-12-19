// A clicked link shows that the next page is loading (PLT-4, 2026-12-19). Read-only.
import { expect, test, type Page } from "@playwright/test";
import { signIn } from "./helpers";

/** Holds every page request back, so the loading state can be seen. */
const slow = (page: Page, ms: number) =>
  page.route("**/*", async (route) => {
    const r = route.request();
    if (r.isNavigationRequest() || (r.headers()["rsc"] && !r.headers()["next-router-prefetch"])) await new Promise((done) => setTimeout(done, ms));
    await route.continue().catch(() => {});
  });

for (const viewport of [{ width: 1280, height: 720 }, { width: 390, height: 844 }]) {
  test(`${viewport.width}px: the bar, the faded link and "Loading…", gone once the page is there`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await signIn(page, "ospge");
    await page.goto("/coordinator/moa");
    await slow(page, 2500);
    const link = page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Companies", exact: true }).locator("visible=true");
    await link.click();
    const progress = page.getByTestId("nav-progress");
    await expect(progress).toBeVisible({ timeout: 500 });
    await expect(page.locator("a[data-loading]")).toHaveCount(1);
    await expect(progress.getByRole("status")).toHaveText("Loading…");
    await page.screenshot({ path: `${process.env.TEMP ?? "tour-shots"}/zz-nav-${viewport.width}.png` });
    await expect(page).toHaveURL(/\/coordinator\/companies$/);
    await expect(progress).toHaveCount(0);
    await expect(page.locator("[data-loading]")).toHaveCount(0);
  });
}

test("a search shows it too; the current page's own link and a download do not", async ({ page }) => {
  await signIn(page, "ospge");
  await page.goto("/coordinator/companies/upload");
  await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Download the template" }).click()]);
  await expect(page.getByTestId("nav-progress")).toHaveCount(0);

  await page.goto("/coordinator/companies");
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Companies", exact: true }).locator("visible=true").click();
  await expect(page.getByTestId("nav-progress")).toHaveCount(0);

  // A search is a full page load, and Playwright waits for it before it looks again: the page itself records the bar.
  const seen: string[] = [];
  page.on("console", (m) => m.text().startsWith("bar:") && seen.push(m.text()));
  await page.evaluate(() => new MutationObserver(() => document.querySelector("[data-testid=nav-progress]") && console.log(`bar: ${document.querySelector("[data-loading]")?.textContent}`)).observe(document.body, { childList: true, subtree: true }));
  await slow(page, 1500);
  await page.getByLabel("Search partner companies").fill("web");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page).toHaveURL(/q=web/);
  expect(seen[0]).toBe("bar: Search");
  await expect(page.getByTestId("nav-progress")).toHaveCount(0);
});
