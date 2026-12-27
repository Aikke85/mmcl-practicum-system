// Checks the handoff helpers themselves (docs/walkthrough/PROJECT.md, Cleanup). Sends nothing: it only switches
// demo users and confirms the cleanup finds no test notice. Run against a local build:
//   npx playwright test tests/e2e/handoffs/helpers.spec.ts
import { test, expect } from "@playwright/test";
import { db } from "../helpers";
import { startHandoff, demoUserIds, actAs, deleteTestNotices, leftoverNotices } from "./handoff";

test("handoff helpers: switch users and clean up without sending anything", async ({ page }) => {
  const since = await startHandoff();
  expect(Date.parse(since)).not.toBeNaN();
  expect(Math.abs(Date.parse(since) - Date.now())).toBeLessThan(5 * 60_000);
  // Every synthetic account, not only the six in ACCOUNTS: a handoff notifies all program staff and other
  // demo students too (found walking Student 7, 2026-12-13).
  const ids = await demoUserIds();
  const { data: andrea } = await db.from("users").select("user_id").eq("email", "2099demo.andrea@live.mcl.edu.ph").single();
  expect(ids).toContain(andrea!.user_id);
  expect(ids.length).toBeGreaterThan(6);
  await actAs(page, "student");
  await expect(page).toHaveURL(/\/student/);
  await actAs(page, "coordinator");
  await expect(page).toHaveURL(/\/coordinator/);
  expect(await deleteTestNotices(since)).toBe(0);
  expect(await leftoverNotices(since)).toBe(0);
});
