// Admin Settings (DUR-25, package 8 part 2, 2026-12-07): each part saves once as the admin and shows
// where it is used. Synthetic names start with E2E-SET-; afterAll deletes what this run made
// (audit_log rows stay: it refuses deletes). Terms are proven in terms.spec.ts.
import path from "node:path";
import { expect, test } from "@playwright/test";
import { DEMO, db, makePdf, signIn, submit } from "./helpers";

const RUN = `E2E-SET-${Date.now().toString(36).toUpperCase()}`; // codes are saved in upper case
const FILES = path.resolve(__dirname, "..", "..", "test-results", "settings");

test.describe.configure({ mode: "serial" });

test.afterAll(async () => {
  await db.from("program").delete().like("code", `${RUN}%`);
  await db.from("department").delete().like("code", `${RUN}%`);
  const { data: stages } = await db.from("pre_deployment_stage").select("stage_id, template_path").like("stage_name", `${RUN}%`);
  for (const s of stages ?? []) {
    if (s.template_path) await db.storage.from("documents").remove([s.template_path as string]);
    await db.from("pre_deployment_stage").delete().eq("stage_id", s.stage_id);
  }
  await db.from("evaluation_criterion").delete().like("label", `${RUN}%`);
});

test("DUR-25: the admin adds a department and a program with required hours; the program is offered on Accounts", async ({ page }) => {
  page.on("dialog", (d) => d.accept());
  const dept = { code: `${RUN}D`, name: `${RUN} College` }; // not RUN: the same "saved" message twice would hide the second redirect
  await signIn(page, "admin");
  await page.goto("/coordinator/settings?tab=programs");
  await page.getByLabel("Department code").fill(dept.code);
  await page.getByLabel("Department or college name").fill(dept.name);
  const d = await submit(page, page.getByRole("button", { name: "Add department" }));
  expect(d.error, `server said: ${d.error}`).toBeNull();
  expect(d.ok).toBe(`${dept.code} saved.`);

  const add = page.locator("div.border-dashed").filter({ hasText: "Add a program" }).locator("form");
  await add.getByLabel("Code").fill(RUN);
  await add.getByLabel("Name", { exact: true }).fill(`${RUN} Program`);
  await add.getByLabel("Department / college").selectOption({ label: `${dept.code} · ${dept.name}` });
  await add.getByLabel("Required hours").fill("321");
  const p = await submit(page, add.getByRole("button", { name: "Add program" }));
  expect(p.error, `server said: ${p.error}`).toBeNull();
  expect(p.ok).toBe(`${RUN} saved.`);

  const { data: saved } = await db.from("program").select("required_hours, department:department_id(code)").eq("code", RUN).single();
  expect(saved).toMatchObject({ required_hours: 321, department: { code: dept.code } });
  await expect(page.locator("summary").filter({ hasText: RUN })).toContainText("321 h");

  // Where it is used: the program can be picked when creating an account.
  await page.goto("/coordinator/accounts");
  await expect(page.locator('select[name="program_id"] option').filter({ hasText: RUN }).first()).toBeAttached();
});

test("DUR-25: the admin adds a checklist item with a blank form; the student sees it and downloads the form", async ({ page }) => {
  page.on("dialog", (d) => d.accept());
  const title = `${RUN} item`;
  const { data: pl } = await db.from("placement").select("student:student_id(program_id)").eq("placement_id", DEMO.gian).single();
  const programId = (pl!.student as unknown as { program_id: string }).program_id;

  await signIn(page, "admin");
  await page.goto("/coordinator/settings?tab=checklist");
  const add = page.locator("div.border-dashed").filter({ hasText: "Add an item" }).locator("form");
  await add.getByLabel("Title").fill(title);
  await add.getByLabel("Type").selectOption("1");
  await add.getByLabel("Phase").selectOption("pre");
  await add.getByLabel("Applies to").selectOption(programId);
  const s = await submit(page, add.getByRole("button", { name: "Add item" }));
  expect(s.error, `server said: ${s.error}`).toBeNull();
  expect(s.ok).toBe("Checklist item saved.");
  const stageId = (await db.from("pre_deployment_stage").select("stage_id").eq("stage_name", title).single()).data!.stage_id as string;

  const item = page.locator("details").filter({ hasText: title });
  await item.locator("summary").click();
  await item.getByLabel(`Blank form for ${title}`).setInputFiles(makePdf(FILES, "blank-form.pdf", "Blank form E2E"));
  const u = await submit(page, item.getByRole("button", { name: "Upload form" }));
  expect(u.error, `server said: ${u.error}`).toBeNull();
  expect(u.ok).toBe(`Form uploaded for "${title}".`);

  // Where it is used: the student's tracker shows the item with its blank form.
  await signIn(page, "student");
  await page.goto("/student/requirements");
  await expect(page.getByText(title, { exact: true }).first()).toBeVisible();
  const task = page.locator(`#doc-${stageId}`);
  await task.locator("summary").click(); // the blank form sits in the item's folded panel
  await expect(task.getByRole("link", { name: "Download blank form" })).toBeVisible();
  const file = await page.request.get(`/api/templates/${stageId}`);
  expect(file.status()).toBe(200);
  expect((await file.body()).subarray(0, 5).toString()).toBe("%PDF-");
});

test("DUR-25: the admin adds a performance criterion; the supervisor's evaluation form shows it", async ({ page }) => {
  const label = `${RUN} works safely`;
  await signIn(page, "admin");
  await page.goto("/coordinator/settings?tab=evaluation");
  const add = page.locator("form").filter({ has: page.getByLabel("New criterion") });
  await add.getByLabel("Criterion type").selectOption("performance");
  await add.getByLabel("New criterion").fill(label);
  const c = await submit(page, add.getByRole("button", { name: "Add" }));
  expect(c.error, `server said: ${c.error}`).toBeNull();
  expect(c.ok).toBe("Criterion saved.");

  // Where it is used: the company supervisor rates the trainee on it.
  await signIn(page, "hte");
  await page.goto(`/hte/trainees/${DEMO.gian}`);
  await expect(page.getByText(label).first()).toBeVisible();
});
