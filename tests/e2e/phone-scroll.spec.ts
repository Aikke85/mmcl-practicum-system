// Every portal must scroll with a finger on a phone (bug found 2026-12-19: the page area grew past the
// screen and was cut off, so nothing scrolled). Read-only.
import { expect, test } from "@playwright/test";
import { signIn, type Role } from "./helpers";

test.use({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true });

const PAGES: [Role, string][] = [
  ["student", "/student/companies"],
  ["adviser", "/faculty"],
  ["adviser", "/faculty/visits"],
  ["coordinator", "/coordinator/students"],
  ["ospge", "/coordinator/companies"],
  ["hte", "/hte"],
];

for (const [role, path] of PAGES) {
  test(`${role}: ${path} scrolls with a swipe and reaches its end`, async ({ page }) => {
    await signIn(page, role);
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const main = page.locator("main");
    const { height, client, bottom } = await main.evaluate((m) => ({ height: m.scrollHeight, client: m.clientHeight, bottom: m.getBoundingClientRect().bottom }));
    expect(bottom, "the page area ends inside the screen").toBeLessThanOrEqual(665);
    test.skip(height <= client + 2, "The page fits the screen.");

    // Swipe up along the left edge, where no field takes the touch.
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 6, y: 500 }] });
    for (const y of [460, 380, 280, 180, 120]) {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 6, y }] });
      await page.waitForTimeout(30);
    }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await expect.poll(() => main.evaluate((m) => m.scrollTop)).toBeGreaterThan(20);
  });
}
