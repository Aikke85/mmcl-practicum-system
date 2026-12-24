// Handoffs an administrator starts, proven by signing in as a receiver (docs/walkthrough/admin.md, METHOD.md step 4).
// Overnight walks 2026-12-14 (aike: "do every user and every function"). Settings actions send no notices
// (app/coordinator/actions.ts); their data handoffs are proven in settings.spec.ts and role-gaps.spec.ts.
// The audience here is every company supervisor, all synthetic demo accounts (checked before sending).
// Run against a local build: npx playwright test tests/e2e/handoffs/admin.spec.ts
import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import { db, submit } from "../helpers";
import { actAs, deleteTestNotices, leftoverNotices, startHandoff, SYNTHETIC_EMAIL } from "./handoff";

test.use({ actionTimeout: 15_000, navigationTimeout: 30_000 });

const SHOTS = "tour-shots/handoffs/admin";
const ANA = "northpeak@example.com";

async function shot(page: Page, name: string) {
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: `${SHOTS}/${name}.png` });
}

test("Admin broadcast to all company supervisors: every active supervisor of every program is told, no one else", async ({ page }) => {
  test.setTimeout(240_000);
  const TITLE = "[walk-test] School-wide supervisor briefing";
  // Who should receive it: every active company supervisor, school-wide. Refuse to send if any is not a demo account.
  const { data: reps } = await db.from("hte_representative").select("user_id, users!inner(email, status)");
  const active = (reps ?? []).filter((r) => (r.users as unknown as { status: string }).status === "active");
  expect(active.length).toBeGreaterThan(0);
  for (const r of active) expect((r.users as unknown as { email: string }).email).toMatch(SYNTHETIC_EMAIL);

  const since = await startHandoff();
  page.on("dialog", (d) => d.accept());
  try {
    await actAs(page, "admin");
    await page.goto("/coordinator/notifications");
    const form = page.locator("form", { has: page.locator("input[name=title]") });
    await form.locator("select[name=target]").selectOption("hte");
    await expect(form.locator("select[name=target] option:checked")).toHaveText("All company supervisors");
    await form.locator("input[name=title]").fill(TITLE);
    await form.locator("textarea[name=body]").fill("[walk-test] Briefing on the evaluation forms.");
    await shot(page, "1-admin-sends");
    const back = await submit(page, form.getByRole("button", { name: "Send" }));
    expect(back.error).toBeNull();
    expect(back.ok).toBe(`Sent to ${active.length} ${active.length === 1 ? "person" : "people"}.`);

    const { data: told } = await db.from("notification").select("user_id").gte("created_at", since);
    expect(new Set((told ?? []).map((n) => n.user_id))).toEqual(new Set(active.map((r) => r.user_id)));

    await actAs(page, ANA);
    await page.goto("/hte");
    await expect(page.locator("main")).toContainText(TITLE);
    await shot(page, "2-supervisor-home-notices");
  } finally {
    await db.from("announcement").delete().eq("title", TITLE);
    await deleteTestNotices(since);
    expect(await leftoverNotices(since)).toBe(0);
  }
});
