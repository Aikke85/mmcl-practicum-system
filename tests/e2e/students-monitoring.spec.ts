// The coordinator's Students page as a monitoring sheet, and its CSV download (2026-11-20). Read-only:
// the only row written is the audit entry the download itself makes.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { ACCOUNTS, db, signIn } from "./helpers";

/** Splits one CSV line (the export quotes cells that hold commas, quotes or newlines). */
function cells(line: string) {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted && c === '"' && line[i + 1] === '"') {
      cur += '"';
      i++;
    } else if (c === '"') quoted = !quoted;
    else if (c === "," && !quoted) {
      out.push(cur);
      cur = "";
    } else cur += c;
  }
  return [...out, cur];
}

async function coordinatorProgram() {
  const { data: user } = await db.from("users").select("user_id").eq("email", ACCOUNTS.coordinator).single();
  const { data: pc } = await db.from("practicum_coordinator").select("program_id").eq("user_id", user!.user_id).single();
  const { data: program } = await db.from("program").select("code").eq("program_id", pc!.program_id).single();
  return program!.code as string;
}

test.describe("coordinator Students monitoring sheet", () => {
  test.beforeEach(async ({ page }) => signIn(page, "coordinator"));

  test("shows company, supervisor, dates, adviser visit, hours and documents per student", async ({ page }) => {
    await page.goto("/coordinator/students");
    const table = page.getByRole("region", { name: "Students" });
    await expect(table.locator("thead th")).toHaveText(["", "Student", "Status", "Company", "Dates", "Adviser", "Hours", "Documents", "Grade", ""]);
    const gian = table.locator("tr", { hasText: "Gian Student" });
    await expect(gian).toContainText(/\d+ of \d+ approved/);
    await expect(gian).toContainText(/Last visit|No visit yet/);
    await expect(gian).toContainText(/ of /);
    await expect(table).not.toContainText("Carlo Student"); // another program
    // The name is a link to the student's page, like the Open button.
    await expect(gian.getByRole("link", { name: /^Gian Student/ })).toHaveAttribute("href", /\/coordinator\/students\//);
    // No program picker for a coordinator (one program).
    await expect(page.getByRole("combobox", { name: "Program" })).toHaveCount(0);
  });

  test("the CSV download has a BOM, the right columns, and only own-program students", async ({ page }) => {
    const code = await coordinatorProgram();
    const since = new Date().toISOString();
    await page.goto("/coordinator/students");
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Download as Excel (CSV)" }).click()]);
    expect(download.suggestedFilename()).toMatch(new RegExp(`^students-${code}-\\d{4}-\\d{2}-\\d{2}\\.csv$`));

    const res = await page.request.get("/api/export/students");
    expect(res.status()).toBe(200);
    const buf = await res.body();
    expect([...buf.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    const lines = buf.toString("utf8").slice(1).split("\r\n");
    expect(cells(lines[0])).toEqual([
      "Student no.", "Name", "Program", "Section", "Qualified", "Status", "Company", "Company supervisor", "Position", "Type of OJT", "Start date", "End date",
      "Practicum adviser", "Visits", "Last visit", "Hours approved", "Required hours", "Documents approved", "Documents required", "Missing documents", "Final grade",
    ]);
    const rows = lines.slice(1).filter(Boolean).map(cells);
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) expect(r[2], `${r[1]} is not in ${code}`).toBe(code);
    expect(rows.some((r) => r[1].startsWith("Gian Student"))).toBe(true);
    expect(rows.some((r) => r[1].startsWith("Carlo Student"))).toBe(false);

    // The filters carry over: a search that matches nobody gives the "no records" line only.
    const none = (await (await page.request.get("/api/export/students?q=zz-no-such-student-zz")).text()).slice(1);
    expect(none).toMatch(/^No records/);

    const { data: logs } = await db.from("audit_log").select("action, actor_email").eq("action", "students.download").gte("created_at", since);
    expect(logs?.some((l) => l.actor_email === ACCOUNTS.coordinator)).toBe(true);
  });
});

for (const role of ["student", "hte"] as const) {
  test(`${role} is refused the students CSV`, async ({ page }) => {
    await signIn(page, role);
    const res = await page.request.get("/api/export/students", { maxRedirects: 0 });
    expect(res.status()).toBe(403);
    expect(await res.text()).not.toContain("Gian Student");
  });
}

for (const viewport of [
  { name: "desktop", width: 1440, height: 900 },
  { name: "phone", width: 390, height: 844 },
]) {
  test.describe(`Students page on ${viewport.name}`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });
    test("passes axe and does not scroll sideways", async ({ page }) => {
      await signIn(page, "coordinator");
      await page.goto("/coordinator/students");
      await page.waitForLoadState("networkidle");
      const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      expect(result.violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes[0]?.target.join(" ")}`)).toEqual([]);
      const sideways = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(sideways, "page scrolls sideways").toBeLessThanOrEqual(0);
    });
  });
}
