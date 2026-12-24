// Confirm acceptance (DUR-5, package 6, 2026-11-30): the company supervisor confirms demo student Gian's
// acceptance, and both the supervisor's list and the coordinator's student page show it.
// afterAll puts back Gian's earlier value and deletes the notifications this run sent.
import { expect, test } from "@playwright/test";
import { DEMO, db, signIn, submit } from "./helpers";

const { gian } = DEMO;
const started = new Date().toISOString();
let before: string | null = null;
let name = "";
let studentUserId = "";

test.describe.configure({ mode: "serial" });

test.describe("confirm acceptance", () => {
  test.beforeAll(async () => {
    const { data: p } = await db.from("placement").select("acceptance_confirmed_at, student_id").eq("placement_id", gian).single();
    before = (p!.acceptance_confirmed_at as string | null) ?? null;
    const { data: s } = await db.from("student").select("user_id").eq("student_id", p!.student_id).single();
    const { data: u } = await db.from("users").select("name").eq("user_id", s!.user_id).single();
    name = u!.name as string;
    studentUserId = s!.user_id as string;
    await db.from("placement").update({ acceptance_confirmed_at: null }).eq("placement_id", gian);
  });

  test.afterAll(async () => {
    await db.from("placement").update({ acceptance_confirmed_at: before }).eq("placement_id", gian);
    // Supervisor walk H3 (2026-12-10): "<company> confirmed the acceptance of <name>" to staff, "<company> confirmed your acceptance" to the student.
    await db.from("notification").delete().like("title", `% confirmed the acceptance of ${name}`).gte("created_at", started);
    await db.from("notification").delete().eq("user_id", studentUserId).like("title", "% confirmed your acceptance").gte("created_at", started);
  });

  test("the supervisor confirms Gian's acceptance; the placement shows it", async ({ page, browser }) => {
    page.on("dialog", (d) => d.accept());
    await signIn(page, "hte");
    await page.goto("/hte");
    const row = page.locator("tr").filter({ has: page.locator(`input[name=placement_id][value="${gian}"]`) });
    const r = await submit(page, row.getByRole("button", { name: "Confirm acceptance" }));
    expect(r.error, `server said: ${r.error}`).toBeNull();
    expect(r.ok).toBe(`Acceptance of ${name} confirmed.`);
    const { data } = await db.from("placement").select("acceptance_confirmed_at").eq("placement_id", gian).single();
    expect(data!.acceptance_confirmed_at).toBeTruthy();
    await expect(page.locator("tr").filter({ hasText: name }).getByText("Confirmed", { exact: true })).toBeVisible();

    const ctx = await browser.newContext();
    const coordinator = await ctx.newPage();
    await signIn(coordinator, "coordinator");
    await coordinator.goto(`/coordinator/students/${gian}`);
    await expect(coordinator.getByText(/Company confirmed the acceptance on/)).toBeVisible();
    await ctx.close();
  });
});
