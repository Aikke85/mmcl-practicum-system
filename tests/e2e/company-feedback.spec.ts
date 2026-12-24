// Company feedback (package 5: POST-8, POST-10, DUR-19, docs/system-definition.md 4.2 and 4.3).
// The OSPGE's printable company ratings page, and the adviser's and coordinator's view of a
// student's company evaluations. Read-only: the tests write nothing.
import { openRecord } from "../../lib/sealed";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { DEMO, db, signIn } from "./helpers";

const PAGE = "/coordinator/companies/ratings";

/** NorthPeak (Gian's company) and what the database says about it, across every term. */
async function northPeak() {
  const { data: placement } = await db.from("placement").select("hte_id").eq("placement_id", DEMO.gian).single();
  const hteId = placement!.hte_id as string;
  const { data: company } = await db.from("hte_company").select("name").eq("hte_id", hteId).single();
  const { data: placements } = await db.from("placement").select("placement_id").eq("hte_id", hteId);
  const ids = (placements ?? []).map((p) => p.placement_id as string);
  const [{ data: host }, { data: visits }] = await Promise.all([
    db.from("hte_evaluation").select("*").in("placement_id", ids),
    db.from("progress_report").select("endorse_next_batch").in("placement_id", ids),
  ]);
  return { name: company!.name as string, host: host ?? [], visits: visits ?? [] };
}

test.describe("OSPGE company ratings", () => {
  test.beforeEach(async ({ page }) => signIn(page, "ospge"));

  test("shows one section per company with averages, comments and the advisers' recommendation", async ({ page }) => {
    const np = await northPeak();
    expect(np.host.length, "demo data: NorthPeak has a student evaluation").toBeGreaterThan(0);
    await page.goto(`${PAGE}?term=all`);
    const section = page.getByRole("region", { name: np.name });
    await expect(section).toBeVisible();
    await expect(section.getByRole("heading", { name: np.name })).toBeVisible();
    // The page's rating equals the database's: the mean of the student evaluations' scores.
    const mean = np.host.reduce((s, e) => s + Number(e.rating), 0) / np.host.length;
    await expect(section.getByText(`${mean.toFixed(2)} / 5`).first()).toBeVisible();
    await expect(section.getByRole("heading", { name: "Student rating per item" })).toBeVisible();
    await expect(section.getByRole("heading", { name: "Student comments" })).toBeVisible();
    // POST-10: the yes / no / undecided counts match the visit logs.
    const count = (m: string) => np.visits.filter((v) => v.endorse_next_batch === m).length;
    await expect(section.getByText(new RegExp(`Across ${np.visits.length} visits?: ${count("yes")} yes · ${count("no")} no · ${count("undecided")} undecided`))).toBeVisible();
    // Companies without trainees are left out.
    await expect(page.getByRole("region", { name: "Vantage Data Systems" })).toHaveCount(0);
  });

  test("prints without the menus, with each company on its own page", async ({ page }) => {
    const np = await northPeak();
    await page.goto(`${PAGE}?term=all`);
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("header").first()).toBeHidden();
    await expect(page.locator("aside").first()).toBeHidden();
    await expect(page.getByRole("button", { name: "Print" })).toBeHidden();
    await expect(page.getByRole("combobox", { name: "Term" })).toBeHidden();
    await expect(page.getByRole("region", { name: np.name })).toBeVisible();
    // Every company but the last ends its page; the last adds no blank page.
    const breaks = await page.locator("main section[aria-label]").evaluateAll((els) => els.map((el) => getComputedStyle(el).breakAfter));
    expect(breaks.slice(0, -1).every((b) => b === "page")).toBe(true);
    expect(breaks[breaks.length - 1]).not.toBe("page");
    // White paper, not the app's grey background.
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(255, 255, 255)");
    // The whole page prints, not one screen of it.
    expect(await page.locator("main").evaluate((el) => getComputedStyle(el).overflowY)).toBe("visible");
  });

  test("is in the menu and linked from the Companies page", async ({ page }) => {
    await page.goto("/coordinator/companies");
    await expect(page.getByRole("link", { name: "Company ratings" }).first()).toHaveAttribute("href", PAGE);
  });
});

test("an admin can open the company ratings", async ({ page }) => {
  await signIn(page, "admin");
  await page.goto(PAGE);
  await expect(page.getByRole("heading", { name: "Company ratings for the Memorandum of Agreement review" })).toBeVisible();
});

for (const role of ["coordinator", "adviser", "student", "hte"] as const) {
  test(`${role} is refused the company ratings`, async ({ page }) => {
    await signIn(page, role);
    await page.goto(PAGE);
    await page.waitForLoadState("networkidle");
    expect(new URL(page.url()).pathname).not.toBe(PAGE);
  });
}

// DUR-19: the adviser and the coordinator see the company's evaluation results for their student.
for (const [role, path] of [
  ["adviser", `/faculty/students/${DEMO.gian}`],
  ["coordinator", `/coordinator/students/${DEMO.gian}`],
] as const) {
  test(`${role} sees Gian's company evaluations`, async ({ page }) => {
    const [{ data: perf }, { data: host }] = await Promise.all([
      db.from("performance_evaluation").select("*").eq("placement_id", DEMO.gian),
      db.from("hte_evaluation").select("*").eq("placement_id", DEMO.gian),
    ]);
    test.skip(!perf?.length || !host?.length, "demo data: Gian currently has no evaluations (matches handoffs/supervisor.spec.ts)");
    const opened = openRecord("performance_evaluation.result_enc", DEMO.gian, perf![0].result_enc, { ratings: {}, score: Number(perf![0].score), remarks: null });
    expect(opened.failed).toBe(false);
    await signIn(page, role);
    await page.goto(path);
    const sheet = (title: string) => page.locator("h3", { hasText: title }).locator("..");
    await expect(sheet("Company supervisor's evaluation of the student")).toContainText(`Average ${opened.value!.score.toFixed(2)} / 5`);
    await expect(sheet("Student's rating of the company")).toContainText(`Average ${Number(host![0].rating).toFixed(2)} / 5`);
  });
}

for (const viewport of [
  { name: "desktop", width: 1440, height: 900 },
  { name: "phone", width: 390, height: 844 },
]) {
  test.describe(`Company ratings on ${viewport.name}`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });
    test("passes axe and does not scroll sideways", async ({ page }) => {
      await signIn(page, "ospge");
      await page.goto(`${PAGE}?term=all`);
      await page.waitForLoadState("networkidle");
      const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      expect(result.violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes[0]?.target.join(" ")}`)).toEqual([]);
      const sideways = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(sideways, "page scrolls sideways").toBeLessThanOrEqual(0);
    });
  });
}
