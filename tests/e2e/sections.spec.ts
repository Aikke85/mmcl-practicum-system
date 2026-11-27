// Practicum sections (DUR-2, 2026-11-27): the coordinator creates a section, moves students into it,
// and filters the Students list, the Grade sheet and the CSV by it. Sections it makes are named
// E2E-SEC-*; afterAll puts every touched placement back on its old section and deletes them.
import { expect, test, type Page } from "@playwright/test";
import { ACCOUNTS, DEMO, db, signIn, submit } from "./helpers";

const { gian, carlo } = DEMO;
const NAME = `E2E-SEC-${Date.now().toString(36)}`;
const touched = new Map<string, string | null>(); // placement_id → section_id before the test

async function currentTerm() {
  const { data } = await db.from("term").select("term_id").eq("is_current", true).single();
  return data!.term_id as string;
}

async function programOf(email: string) {
  const { data: user } = await db.from("users").select("user_id").eq("email", email).single();
  const { data: pc } = await db.from("practicum_coordinator").select("program_id").eq("user_id", user!.user_id).single();
  return pc!.program_id as string;
}

async function remember(placementId: string) {
  if (touched.has(placementId)) return;
  const { data } = await db.from("placement").select("section_id").eq("placement_id", placementId).single();
  touched.set(placementId, (data?.section_id as string | null) ?? null);
}

async function sectionOf(placementId: string) {
  const { data } = await db.from("placement").select("section_id").eq("placement_id", placementId).single();
  return (data?.section_id as string | null) ?? null;
}

async function sectionId(name: string) {
  const { data } = await db.from("section").select("section_id").eq("name", name).maybeSingle();
  return (data?.section_id as string | undefined) ?? null;
}

/** Another active own-program student this term, besides Gian. */
async function secondStudent() {
  const term = await currentTerm();
  const program = await programOf(ACCOUNTS.coordinator);
  const { data: students } = await db.from("student").select("student_id").eq("program_id", program);
  const { data: gianRow } = await db.from("placement").select("student_id").eq("placement_id", gian).single();
  const ids = (students ?? []).map((s) => s.student_id as string).filter((id) => id !== gianRow!.student_id);
  const { data: placements } = await db.from("placement").select("placement_id, student_id").eq("term_id", term).in("student_id", ids);
  for (const p of placements ?? []) {
    const { data: s } = await db.from("student").select("user_id").eq("student_id", p.student_id).single();
    const { data: u } = await db.from("users").select("name, status").eq("user_id", s!.user_id).single();
    if (u?.status === "active") return { id: p.placement_id as string, name: u.name as string };
  }
  throw new Error("Need a second active own-program student in the demo data.");
}

async function addSection(page: Page, name: string) {
  await page.goto("/coordinator/sections");
  await page.getByLabel("New section").fill(name);
  return submit(page, page.getByRole("button", { name: "Add section" }));
}

test.describe.configure({ mode: "serial" });

test.describe("coordinator sections", () => {
  test.beforeEach(async ({ page }) => signIn(page, "coordinator"));

  test.afterAll(async () => {
    for (const [placementId, before] of touched) await db.from("placement").update({ section_id: before }).eq("placement_id", placementId);
    const { data } = await db.from("section").select("section_id").like("name", "E2E-SEC-%");
    const ids = (data ?? []).map((r) => r.section_id as string);
    if (ids.length) {
      await db.from("placement").update({ section_id: null }).in("section_id", ids);
      await db.from("section").delete().in("section_id", ids);
    }
  });

  test("creates a section, refuses a duplicate in another case", async ({ page }) => {
    const r = await addSection(page, NAME);
    expect(r.error, `server said: ${r.error}`).toBeNull();
    expect(r.ok).toBe(`Section ${NAME} added.`);
    await expect(page.getByRole("region", { name: /sections$/ }).getByText(NAME, { exact: true })).toBeVisible();
    const dup = await addSection(page, `  ${NAME.toLowerCase()} `);
    expect(dup.error).toBe(`${NAME.toLowerCase()} already exists this term.`);
  });

  test("moves two students by ticking, then filters the Students list and the Grade sheet by it", async ({ page }) => {
    const other = await secondStudent();
    await remember(gian);
    await remember(other.id);
    const id = (await sectionId(NAME))!;

    await page.goto("/coordinator/students");
    await page.getByRole("checkbox", { name: "Select Gian Student", exact: true }).check();
    await page.getByRole("checkbox", { name: `Select ${other.name}`, exact: true }).check();
    await page.getByLabel("Section for the ticked students").selectOption({ label: NAME });
    const r = await submit(page, page.getByRole("button", { name: "Move selected" }));
    expect(r.error, `server said: ${r.error}`).toBeNull();
    expect(r.ok).toBe(`Moved 2 students to ${NAME}.`);
    expect(await sectionOf(gian)).toBe(id);
    expect(await sectionOf(other.id)).toBe(id);

    await page.goto(`/coordinator/students?section=${id}`);
    const table = page.getByRole("region", { name: "Students" });
    await expect(table.locator("tbody tr")).toHaveCount(2);
    await expect(table).toContainText(NAME);

    await page.goto(`/coordinator/grades?section=${id}`);
    const sheet = page.getByRole("region", { name: "Grade sheet" });
    await expect(sheet.locator("tbody tr")).toHaveCount(2);
    await expect(sheet).toContainText("Gian Student");
  });

  test("the Students CSV shows the placement's section", async ({ page }) => {
    const id = (await sectionId(NAME))!;
    const res = await page.request.get(`/api/export/students?section=${id}`);
    expect(res.status()).toBe(200);
    const lines = (await res.text()).slice(1).trim().split(/\r\n/);
    const head = lines[0].split(",");
    const col = head.indexOf("Section");
    expect(col).toBeGreaterThan(-1);
    expect(lines.length).toBe(3);
    for (const line of lines.slice(1)) expect(line.split(",")[col]).toBe(NAME);
  });

  test("refuses to delete a section that has students", async ({ page }) => {
    await page.goto("/coordinator/sections");
    const row = page.locator("tr", { hasText: NAME });
    await expect(row.getByText("Has students")).toBeVisible();
    await expect(row.getByRole("button", { name: `Delete ${NAME}` })).toHaveCount(0);
  });

  test("refuses a forged section from another program", async ({ page }) => {
    // A section of Carlo's program (BSCS), made directly in the database.
    const { data: carloRow } = await db.from("placement").select("student_id, term_id").eq("placement_id", carlo).single();
    const { data: st } = await db.from("student").select("program_id").eq("student_id", carloRow!.student_id).single();
    const foreignName = `${NAME}-X`;
    const { data: foreign } = await db.from("section").insert({ program_id: st!.program_id, term_id: carloRow!.term_id, name: foreignName }).select("section_id").single();
    const foreignId = foreign!.section_id as string;
    await remember(gian);
    const before = await sectionOf(gian);

    // Student page: swap the picker's value for the foreign section, then save.
    await page.goto(`/coordinator/students/${gian}`);
    await page.locator('select[name="section_id"]').evaluate((el, v) => {
      const s = el as HTMLSelectElement;
      s.options[0].value = v;
      s.value = v;
    }, foreignId);
    page.once("dialog", (d) => d.accept());
    const r = await submit(page, page.getByRole("button", { name: "Save placement" }));
    expect(r.error).toBe("That section is not in this student's program and term.");
    expect(await sectionOf(gian)).toBe(before);

    // Students list: the bulk move with the foreign section.
    await page.goto("/coordinator/students");
    await page.getByRole("checkbox", { name: "Select Gian Student" }).check();
    await page.getByLabel("Section for the ticked students").evaluate((el, v) => {
      const s = el as HTMLSelectElement;
      s.options[1].value = v;
      s.value = v;
    }, foreignId);
    const r2 = await submit(page, page.getByRole("button", { name: "Move selected" }));
    expect(r2.error).toBe("That section is outside your program.");
    expect(await sectionOf(gian)).toBe(before);
  });

  test("deletes an empty section", async ({ page }) => {
    const empty = `${NAME}-E`;
    await addSection(page, empty);
    page.once("dialog", (d) => d.accept());
    const r = await submit(page, page.getByRole("button", { name: `Delete ${empty}` }));
    expect(r.error, `server said: ${r.error}`).toBeNull();
    expect(r.ok).toBe(`Section ${empty} deleted.`);
    expect(await sectionId(empty)).toBeNull();
  });
});
