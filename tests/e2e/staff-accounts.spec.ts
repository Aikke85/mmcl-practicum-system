// Package 8 part 2, proofs from system-definition 4.7 (2026-12-07):
// DUR-1 the admin creates the staff accounts (coordinator, OSPGE, admin), and the coordinator creates
// an adviser for their own program. Each new account signs in and lands on its own portal.
// Accounts are e2e.staff-<role>.<run>@example.com; afterAll deletes their role rows, users rows and
// Auth users (audit_log rows stay: it refuses deletes).
import { expect, test, type Browser, type Page } from "@playwright/test";
import { ACCOUNTS, db, signIn, submit } from "./helpers";

const RUN = Date.now().toString(36);
const PASSWORD_NEW = `E2e-staff-${RUN}`;
const email = (role: string) => `e2e.staff-${role}.${RUN}@example.com`;
const STAFF = [
  { role: "coordinator", name: `E2E Staff Coordinator ${RUN}`, home: "/coordinator" },
  { role: "ospge", name: `E2E Staff OSPGE ${RUN}`, home: "/coordinator/moa" },
  { role: "admin", name: `E2E Staff Admin ${RUN}`, home: "/coordinator" },
] as const;
const ROLE_TABLE: Record<string, string | null> = { coordinator: "practicum_coordinator", admin: "admin", faculty: "faculty_adviser", ospge: null };

test.describe.configure({ mode: "serial" });

async function programOf(table: "practicum_coordinator" | "faculty_adviser", userEmail: string) {
  const { data: u } = await db.from("users").select("user_id").eq("email", userEmail).single();
  const { data } = await db.from(table).select("program_id").eq("user_id", u!.user_id).single();
  return data!.program_id as string;
}

/** Signs the new account in with its temporary password and returns the page it lands on. */
async function landing(browser: Browser, userEmail: string) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await signIn(page, userEmail, PASSWORD_NEW);
  const path = new URL(page.url()).pathname;
  await ctx.close();
  return path;
}

async function create(page: Page, fields: { role: string; name: string; email: string; program?: string }) {
  await page.goto("/coordinator/accounts");
  const form = page.locator("form:visible").filter({ has: page.locator("[name=full_name]") }).first();
  await form.locator("[name=role]").selectOption(fields.role);
  await form.locator("[name=full_name]").fill(fields.name);
  await form.locator("[name=email]").fill(fields.email);
  await form.locator("[name=password]").fill(PASSWORD_NEW);
  if (fields.program) await form.locator("[name=program_id]").selectOption(fields.program);
  return submit(page, form.getByRole("button", { name: /create/i }));
}

test.afterAll(async () => {
  const { data: users } = await db.from("users").select("user_id, role").like("email", `e2e.staff-%.${RUN}@example.com`);
  for (const u of users ?? []) {
    const table = ROLE_TABLE[u.role as string];
    if (table) await db.from(table).delete().eq("user_id", u.user_id);
    await db.from("users").delete().eq("user_id", u.user_id);
    await db.auth.admin.deleteUser(u.user_id as string);
  }
});

test("DUR-1: the admin creates a coordinator, an OSPGE staff member and an admin; each signs in", async ({ page, browser }) => {
  const program = await programOf("practicum_coordinator", ACCOUNTS.coordinator);
  await signIn(page, "admin");
  for (const s of STAFF) {
    const r = await create(page, { role: s.role, name: s.name, email: email(s.role), program: s.role === "coordinator" ? program : undefined });
    expect(r.error, `server said: ${r.error}`).toBeNull();
    expect(r.ok).toBe(`Account created for ${s.name}. Share the email and temporary password with them.`);

    const { data: user } = await db.from("users").select("user_id, role, status, name").eq("email", email(s.role)).single();
    expect(user).toMatchObject({ role: s.role, status: "active", name: s.name });
    const table = ROLE_TABLE[s.role];
    if (table) expect((await db.from(table).select("user_id").eq("user_id", user!.user_id)).data).toHaveLength(1);
    const { data: audit } = await db.from("audit_log").select("actor_email").eq("action", "account.create").eq("entity_id", user!.user_id);
    expect(audit!.map((a) => a.actor_email)).toEqual([ACCOUNTS.admin]);

    expect(await landing(browser, email(s.role))).toBe(s.home);
  }
  expect(await programOf("practicum_coordinator", email("coordinator"))).toBe(program);
});

test("DUR-1: the coordinator creates an adviser for their program, and cannot make staff accounts", async ({ page, browser }) => {
  const program = await programOf("practicum_coordinator", ACCOUNTS.coordinator);
  await signIn(page, "coordinator");
  await page.goto("/coordinator/accounts");
  const roles = page.locator("form:visible [name=role]").first();
  for (const staff of ["coordinator", "ospge", "admin"]) await expect(roles.locator(`option[value="${staff}"]`)).toHaveCount(0);

  const name = `E2E Staff Adviser ${RUN}`;
  const r = await create(page, { role: "faculty", name, email: email("faculty") });
  expect(r.error, `server said: ${r.error}`).toBeNull();
  expect(r.ok).toBe(`Account created for ${name}. Share the email and temporary password with them.`);
  expect(await programOf("faculty_adviser", email("faculty"))).toBe(program);
  expect(await landing(browser, email("faculty"))).toBe("/faculty");
});
