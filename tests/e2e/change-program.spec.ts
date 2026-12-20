// DUR-1: the admin moves a practicum adviser and a coordinator to another program.
// Accounts are e2e.move-<role>.<run>@example.com; afterAll deletes their role rows, users rows and
// Auth users (audit_log rows stay: it refuses deletes).
import { expect, test, type Page } from "@playwright/test";
import { db, signIn, submit } from "./helpers";

const RUN = Date.now().toString(36);
const PASSWORD_NEW = `E2e-move-${RUN}`;
const email = (role: string) => `e2e.move-${role}.${RUN}@example.com`;
const ROLE_TABLE: Record<string, string> = { student: "student", faculty: "faculty_adviser", coordinator: "practicum_coordinator" };

test.describe.configure({ mode: "serial" });

test.afterAll(async () => {
  const { data: users } = await db.from("users").select("user_id, role").like("email", `e2e.move-%.${RUN}@example.com`);
  for (const u of users ?? []) {
    if (u.role === "student") {
      const { data: s } = await db.from("student").select("student_id").eq("user_id", u.user_id);
      for (const x of s ?? []) {
        await db.from("placement").delete().eq("student_id", x.student_id);
        await db.from("student_term").delete().eq("student_id", x.student_id);
      }
    }
    await db.from(ROLE_TABLE[u.role as string]).delete().eq("user_id", u.user_id);
    await db.from("users").delete().eq("user_id", u.user_id);
    await db.auth.admin.deleteUser(u.user_id as string);
  }
});

async function create(page: Page, role: string, name: string, programId: string) {
  await page.goto("/coordinator/accounts");
  const form = page.locator("form:visible").filter({ has: page.locator("[name=full_name]") }).first();
  await form.locator("[name=role]").selectOption(role);
  await form.locator("[name=full_name]").fill(name);
  await form.locator("[name=email]").fill(email(role));
  await form.locator("[name=password]").fill(PASSWORD_NEW);
  await form.locator("[name=program_id]").selectOption(programId);
  const r = await submit(page, form.getByRole("button", { name: /create/i }));
  expect(r.error, `server said: ${r.error}`).toBeNull();
}

test("DUR-1: the admin changes an adviser's and a coordinator's program", async ({ page }) => {
  const { data: programs } = await db.from("program").select("program_id, code").order("code").limit(2);
  const [from, to] = programs!;
  const { data: term } = await db.from("term").select("term_id").eq("is_current", true).single();
  await signIn(page, "admin");
  for (const role of ["faculty", "coordinator"]) {
    const name = `E2E Move ${role} ${RUN}`;
    await create(page, role, name, from.program_id);
    const { data: user } = await db.from("users").select("user_id").eq("email", email(role)).single();
    const before = await db.from(ROLE_TABLE[role]).select("*").eq("user_id", user!.user_id).single();

    // A moved coordinator's current students pass to someone who stays. One demo placement is
    // lent to the new account and put back afterwards.
    let lent: { placement_id: string; coordinator_id: string | null } | null = null;
    if (role === "coordinator") {
      const { data: p } = await db.from("placement").select("placement_id, coordinator_id").eq("term_id", term!.term_id).not("status", "in", "(completed,withdrawn)").limit(1).single();
      lent = p;
      await db.from("placement").update({ coordinator_id: before.data!.coordinator_id }).eq("placement_id", p!.placement_id);
    }

    // The create action may still be settling, which aborts a navigation started too early.
    await expect(async () => void (await page.goto(`/coordinator/accounts?q=${encodeURIComponent(name)}`))).toPass({ timeout: 30_000 });
    const row = page.getByRole("row").filter({ hasText: name });
    await row.getByText("Change program").click();
    await row.getByLabel(`New program for ${name}`).selectOption(to.program_id);
    page.once("dialog", (d) => d.accept());
    const r = await submit(page, row.getByRole("button", { name: "Move", exact: true }));
    if (lent) {
      const { data: now } = await db.from("placement").select("coordinator_id").eq("placement_id", lent.placement_id).single();
      await db.from("placement").update({ coordinator_id: lent.coordinator_id }).eq("placement_id", lent.placement_id);
      expect(now!.coordinator_id).not.toBe(before.data!.coordinator_id);
      const { data: stayers } = await db.from("practicum_coordinator").select("coordinator_id").eq("program_id", from.program_id);
      expect([null, ...stayers!.map((c) => c.coordinator_id)]).toContain(now!.coordinator_id);
    }
    expect(r.error, `server said: ${r.error}`).toBeNull();
    expect(r.ok).toBe(`${name} is now in ${to.code}.`);

    const after = await db.from(ROLE_TABLE[role]).select("*").eq("user_id", user!.user_id).single();
    expect(after.data).toEqual({ ...before.data, program_id: to.program_id }); // the same record, moved
    const { data: audit } = await db.from("audit_log").select("action").eq("action", "account.program_change").eq("entity_id", user!.user_id);
    expect(audit).toHaveLength(1);
  }
});

test("DUR-1: the admin moves a student, who gets the new program's hours and coordinator", async ({ page }) => {
  const { data: programs } = await db.from("program").select("program_id, code, required_hours").order("code").limit(2);
  const [from, to] = programs!;
  const name = `E2E Move student ${RUN}`;
  await signIn(page, "admin");
  await page.goto("/coordinator/accounts");
  const form = page.locator("form:visible").filter({ has: page.locator("[name=full_name]") }).first();
  await form.locator("[name=role]").selectOption("student");
  await form.locator("[name=full_name]").fill(name);
  await form.locator("[name=email]").fill(email("student"));
  await form.locator("[name=password]").fill(PASSWORD_NEW);
  await form.locator("[name=program_id]").selectOption(from.program_id);
  await form.locator("[name=student_no]").fill(`E2E-${RUN}`);
  const made = await submit(page, form.getByRole("button", { name: /create/i }));
  expect(made.error, `server said: ${made.error}`).toBeNull();

  await expect(async () => void (await page.goto(`/coordinator/accounts?q=${encodeURIComponent(name)}`))).toPass({ timeout: 30_000 });
  const row = page.getByRole("row").filter({ hasText: name });
  await row.getByText("Change program").click();
  await row.getByLabel(`New program for ${name}`).selectOption(to.program_id);
  page.once("dialog", (d) => d.accept());
  const r = await submit(page, row.getByRole("button", { name: "Move", exact: true }));
  expect(r.ok).toBe(`${name} is now in ${to.code}.`);

  const { data: user } = await db.from("users").select("user_id").eq("email", email("student")).single();
  const { data: student } = await db.from("student").select("student_id, program_id, student_number").eq("user_id", user!.user_id).single();
  expect(student).toMatchObject({ program_id: to.program_id, student_number: `E2E-${RUN}` });
  const { data: placements } = await db.from("placement").select("required_hours, adviser_id, section_id, coordinator_id").eq("student_id", student!.student_id);
  expect(placements).toHaveLength(1);
  expect(placements![0]).toMatchObject({ required_hours: to.required_hours, adviser_id: null, section_id: null });
});

test("DUR-1: an adviser who still has students this term is not moved", async ({ page }) => {
  const { data: term } = await db.from("term").select("term_id").eq("is_current", true).single();
  const { data: busy } = await db.from("placement").select("adviser_id").eq("term_id", term!.term_id).not("adviser_id", "is", null).not("status", "in", "(completed,withdrawn)").limit(1).single();
  const { data: adviser } = await db.from("faculty_adviser").select("user_id, program_id").eq("adviser_id", busy!.adviser_id).single();
  const { data: user } = await db.from("users").select("name").eq("user_id", adviser!.user_id).single();
  await signIn(page, "admin");
  await page.goto(`/coordinator/accounts?role=faculty&q=${encodeURIComponent(user!.name)}`);
  const row = page.getByRole("row").filter({ hasText: user!.name });
  await row.getByText("Change program").click();
  await row.getByRole("combobox").selectOption({ index: 1 });
  page.once("dialog", (d) => d.accept());
  const r = await submit(page, row.getByRole("button", { name: "Move", exact: true }));
  expect(r.error).toContain("this term. Give them another adviser");
  const after = await db.from("faculty_adviser").select("program_id").eq("user_id", adviser!.user_id).single();
  expect(after.data!.program_id).toBe(adviser!.program_id);
});

test("DUR-1: a coordinator has no Change program control", async ({ page }) => {
  await signIn(page, "coordinator");
  await page.goto("/coordinator/accounts");
  await expect(page.getByRole("row").first()).toBeVisible();
  await expect(page.getByText("Change program")).toHaveCount(0);
});
