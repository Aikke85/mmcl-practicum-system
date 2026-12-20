// The coordinator's class grade sheet (/coordinator/grades, 2026-11-20). It changes one live demo
// grade (Gian's: a temporary "(test)" grade is seeded, cleared through the page, then his row is
// restored exactly as it was) and tries forged saves that must be refused.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { ACCOUNTS, DEMO, db, signIn } from "./helpers";

const { gian, carlo } = DEMO;

async function gradeRow(placementId: string) {
  const { data } = await db.from("final_grade").select("*").eq("placement_id", placementId).maybeSingle();
  return data as Record<string, unknown> | null;
}

/** Puts a final_grade row back exactly as it was (or removes it if there was none). */
async function restore(placementId: string, before: Record<string, unknown> | null) {
  if (before) await db.from("final_grade").upsert(before, { onConflict: "placement_id" });
  else await db.from("final_grade").delete().eq("placement_id", placementId);
}

/**
 * Gives a placement a temporary grade so the test has one to clear (the demo leaves Gian ungraded:
 * his documents are not all approved, and a locked student without a grade has a disabled field).
 * The test's restore() removes it again.
 */
async function seedGrade(placementId: string) {
  const { data: me } = await db.from("users").select("user_id").eq("email", ACCOUNTS.coordinator).single();
  const { data: coord } = await db.from("practicum_coordinator").select("coordinator_id").eq("user_id", me!.user_id).single();
  const { error } = await db
    .from("final_grade")
    .upsert({ placement_id: placementId, coordinator_id: coord!.coordinator_id, letter_grade: "2.00", notes: "(test) seeded by grade-sheet.spec.ts" }, { onConflict: "placement_id" });
  if (error) throw error;
}

async function save(page: Page) {
  page.once("dialog", (d) => d.accept());
  await Promise.all([
    page.waitForURL((u) => u.searchParams.has("ok") || u.searchParams.has("error"), { timeout: 45_000 }),
    page.getByRole("button", { name: "Save grades" }).click(),
  ]);
  await page.waitForLoadState("networkidle");
  const u = new URL(page.url());
  return { ok: u.searchParams.get("ok"), error: u.searchParams.get("error") };
}

// Clearing a grade tells the student (walk finding C7); these notices go to the demo student Gian.
const REMOVED = "Your practicum grade was removed. The coordinator will encode it again.";
const FILE_START = new Date().toISOString();

test.describe("coordinator grade sheet", () => {
  test.beforeEach(async ({ page }) => signIn(page, "coordinator"));
  test.afterAll(async () => {
    await db.from("notification").delete().eq("title", REMOVED).gte("created_at", FILE_START);
  });

  test("shows one row per own-program student with the evaluation columns", async ({ page }) => {
    await page.goto("/coordinator/grades");
    const table = page.getByRole("region", { name: "Grade sheet" });
    await expect(table.locator("thead th")).toHaveText(["Student", "Adviser evaluation", "Supervisor evaluation", "Documents", "Presentation", "Final grade"]);
    const row = table.locator("tr", { hasText: "Gian Student" });
    await expect(row).toContainText(/\d+ of \d+ approved/);
    await expect(table).not.toContainText("Carlo Student");
    await expect(page.getByText("Project layout, not the official grade sheet template")).toBeVisible();
    // The menu has the page right after Requirements.
    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav.getByRole("link", { name: "Grade sheet" })).toBeVisible();
  });

  test("saving one changed grade writes only that row (Gian cleared, then restored)", async ({ page }) => {
    const before = await gradeRow(gian);
    const others = (await db.from("final_grade").select("placement_id, letter_grade, grade_enc").neq("placement_id", gian)).data;
    const since = new Date().toISOString();
    try {
      await seedGrade(gian);
      await page.goto("/coordinator/grades");
      const input = page.getByRole("textbox", { name: /^Final grade for Gian Student/ });
      await expect(input).toBeEnabled(); // locked, but a grade exists: clearing is allowed
      await input.fill("");
      const r = await save(page);
      expect(r.error, `server said: ${r.error}`).toBeNull();
      expect(r.ok).toBe("1 grade saved.");
      await expect(page.getByRole("region", { name: "Grade sheet" }).locator("tr", { hasText: "Gian Student" })).toContainText("Saved");

      expect(await gradeRow(gian)).toBeNull();
      expect((await db.from("final_grade").select("placement_id, letter_grade, grade_enc").neq("placement_id", gian)).data).toEqual(others);
      const { data: logs } = await db.from("audit_log").select("entity_id, details").eq("action", "placement.grade").eq("actor_email", ACCOUNTS.coordinator).gte("created_at", since);
      expect(logs?.map((l) => l.entity_id)).toEqual([gian]);
      const { data: told } = await db.from("notification").select("notification_id").eq("title", REMOVED).gte("created_at", since);
      expect(told, "the student is told the grade was removed (C7)").toHaveLength(1);

      // The student's page shows the change.
      await page.goto(`/coordinator/students/${gian}`);
      await expect(page.locator("[name=final_grade]")).toHaveValue("");
    } finally {
      await restore(gian, before);
    }
    const after = await gradeRow(gian);
    console.log(`LIVE-DATA Gian final_grade before=${JSON.stringify(before)} after=${JSON.stringify(after)}`);
    expect(after).toEqual(before);
  });

  test("a forged grade for a locked student is refused and the others still save", async ({ page }) => {
    const gianBefore = await gradeRow(gian);
    await seedGrade(gian);
    await page.goto("/coordinator/grades");
    const bea = page.getByRole("textbox", { name: /^Final grade for Bea Student/ });
    let id = "";
    let before: Record<string, unknown> | null = null;
    try {
      await expect(bea).toBeDisabled();
      id = (await bea.getAttribute("name"))!.slice("grade:".length);
      before = await gradeRow(id);
      // Skip the browser's lock: enable the field and type a grade, as a hand-made request would.
      await bea.evaluate((el: HTMLInputElement) => {
        el.disabled = false;
        el.value = "1.00";
      });
      // In the same save, a valid change (clearing Gian's grade) must still go through.
      await page.getByRole("textbox", { name: /^Final grade for Gian Student/ }).fill("");
      const r = await save(page);
      expect(r.error).toContain("1 saved.");
      expect(r.error).toContain("locked");
      const table = page.getByRole("region", { name: "Grade sheet" });
      await expect(table.locator("tr", { hasText: "Bea Student" })).toContainText("Not saved: documents still missing");
      await expect(table.locator("tr", { hasText: "Gian Student" })).toContainText("Saved");
      expect(await gradeRow(id)).toEqual(before);
      expect(await gradeRow(gian)).toBeNull();
    } finally {
      if (id) await restore(id, before);
      await restore(gian, gianBefore);
    }
    console.log(`LIVE-DATA Bea final_grade before=${JSON.stringify(before)} after=${JSON.stringify(await gradeRow(id))}`);
    console.log(`LIVE-DATA Gian final_grade (second test) before=${JSON.stringify(gianBefore)} after=${JSON.stringify(await gradeRow(gian))}`);
    expect(await gradeRow(gian)).toEqual(gianBefore);
  });

  test("a forged row for another program's student is refused", async ({ page }) => {
    const before = await gradeRow(carlo);
    try {
      await page.goto("/coordinator/grades");
      await page.locator("form", { has: page.getByRole("button", { name: "Save grades" }) }).evaluate((form, carlo) => {
        for (const [name, value] of [["placement_id", carlo], [`grade:${carlo}`, "1.00"]]) {
          const i = document.createElement("input");
          i.type = "hidden";
          i.name = name;
          i.value = value;
          form.appendChild(i);
        }
      }, carlo);
      const r = await save(page);
      expect(r.error).toContain("not one of your current students");
      expect(await gradeRow(carlo)).toEqual(before);
    } finally {
      await restore(carlo, before);
    }
    console.log(`LIVE-DATA Carlo final_grade before=${JSON.stringify(before)} after=${JSON.stringify(await gradeRow(carlo))}`);
  });

  test("the CSV has a BOM, the grade sheet columns and only own-program students", async ({ page }) => {
    const since = new Date().toISOString();
    await page.goto("/coordinator/grades");
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Download grade sheet (CSV)" }).click()]);
    expect(download.suggestedFilename()).toMatch(/^grade-sheet-BSIT-.+-\d{4}-\d{2}-\d{2}\.csv$/);

    const res = await page.request.get("/api/export/grades");
    expect(res.status()).toBe(200);
    const buf = await res.body();
    expect([...buf.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    const lines = buf.toString("utf8").slice(1).split("\r\n").filter(Boolean);
    expect(lines[0]).toBe(
      "Student no.,Name,Program,Section,Practicum adviser,Adviser evaluation,Company supervisor evaluation,Documents approved,Documents required,Presentation score,Final grade,Grade notes",
    );
    const rows = lines.slice(1);
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) expect(r.split(",")[2], r).toBe("BSIT");
    expect(rows.some((r) => r.includes("Gian Student"))).toBe(true);
    expect(rows.some((r) => r.includes("Carlo Student"))).toBe(false);

    const { data: logs } = await db.from("audit_log").select("actor_email").eq("action", "grades.download").gte("created_at", since);
    expect(logs?.some((l) => l.actor_email === ACCOUNTS.coordinator)).toBe(true);
  });
});

for (const role of ["student", "hte"] as const) {
  test(`${role} is refused the grade sheet page and its CSV`, async ({ page }) => {
    await signIn(page, role);
    const res = await page.request.get("/api/export/grades", { maxRedirects: 0 });
    expect(res.status()).toBe(403);
    const raw = await (await page.request.get("/coordinator/grades", { maxRedirects: 0 })).text();
    expect(raw).not.toContain("Bea Student");
    await page.goto("/coordinator/grades");
    await page.waitForLoadState("networkidle");
    expect(new URL(page.url()).pathname).not.toBe("/coordinator/grades");
  });
}

for (const viewport of [
  { name: "desktop", width: 1440, height: 900 },
  { name: "phone", width: 390, height: 844 },
]) {
  test.describe(`Grade sheet on ${viewport.name}`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });
    test("passes axe and does not scroll sideways", async ({ page }) => {
      await signIn(page, "coordinator");
      await page.goto("/coordinator/grades");
      await page.waitForLoadState("networkidle");
      const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      expect(result.violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes[0]?.target.join(" ")}`)).toEqual([]);
      const sideways = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(sideways, "page scrolls sideways").toBeLessThanOrEqual(0);
    });
  });
}
