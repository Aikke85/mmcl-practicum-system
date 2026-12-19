// Accounts (DUR-1, package 6, 2026-11-30): the coordinator imports students from pasted CSV lines and
// resets a password by hand. Create and deactivate are proven in lifecycle.spec.ts.
// Everything it makes is named E2E-ACC-* / e2e.imp*.<run>@example.com; afterAll deletes the accounts
// (auth user, users, student, placement) and the section.
import { expect, test, type Browser } from "@playwright/test";
import { ACCOUNTS, db, formWith, signIn, submit } from "./helpers";

const RUN = Date.now().toString(36);
const SECTION = `E2E-ACC-${RUN}`;
const EMAILS = [1, 2, 3].map((n) => `e2e.imp${n}.${RUN}@example.com`);
const IMPORT_PASSWORD = `E2e-imp-${RUN}`;
const NEW_PASSWORD = `E2e-new-${RUN}`;
const LINES = [
  `E2E Import One ${RUN}, ${EMAILS[0]}, E2E-${RUN}-1`,
  `E2E Import Two ${RUN}, ${EMAILS[1]}, E2E-${RUN}-2, ${SECTION}`,
  `E2E Import Three ${RUN}, ${EMAILS[2]}, E2E-${RUN}-3, NO-SUCH-${RUN}`,
];

let sectionId: string | null = null;

async function currentTerm() {
  const { data } = await db.from("term").select("term_id").eq("is_current", true).single();
  return data!.term_id as string;
}

/** The current-term placement of an imported student, or null when the account does not exist. */
async function placementOf(email: string) {
  const { data: user } = await db.from("users").select("user_id, role, status").eq("email", email).maybeSingle();
  if (!user) return null;
  const { data: student } = await db.from("student").select("student_id").eq("user_id", user.user_id).single();
  const { data: placement } = await db.from("placement").select("placement_id, section_id").eq("student_id", student!.student_id).eq("term_id", await currentTerm()).single();
  return { user, placement: placement! };
}

/** Tries to sign in and reports where the browser ended up. */
async function trySignIn(browser: Browser, email: string, password: string) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto("/login");
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.click("button[type=submit]");
  const result = await Promise.race([
    page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 30_000 }).then(() => "signed in"),
    // The login form's own error line; Next.js's empty route announcer also has role="alert".
    page.locator("p[role=alert]").waitFor({ timeout: 30_000 }).then(async () => (await page.locator("p[role=alert]").innerText()).trim()),
  ]);
  await ctx.close();
  return result;
}

test.describe.configure({ mode: "serial" });

test.describe("accounts: CSV import and password reset", () => {
  test.beforeAll(async () => {
    const { data: user } = await db.from("users").select("user_id").eq("email", ACCOUNTS.coordinator).single();
    const { data: pc } = await db.from("practicum_coordinator").select("program_id").eq("user_id", user!.user_id).single();
    const { data, error } = await db.from("section").insert({ program_id: pc!.program_id, term_id: await currentTerm(), name: SECTION }).select("section_id").single();
    expect(error?.message ?? null).toBeNull();
    sectionId = data!.section_id as string;
  });

  test.afterAll(async () => {
    const { data: users } = await db.from("users").select("user_id").in("email", EMAILS);
    for (const { user_id } of users ?? []) {
      const { data: students } = await db.from("student").select("student_id").eq("user_id", user_id);
      for (const { student_id } of students ?? []) {
        const { data: placements } = await db.from("placement").select("placement_id").eq("student_id", student_id);
        for (const { placement_id } of placements ?? []) await db.from("notification").delete().like("link", `%${placement_id}%`);
        await db.from("placement").delete().eq("student_id", student_id);
        await db.from("assessment_result").delete().eq("student_id", student_id);
        await db.from("student").delete().eq("student_id", student_id);
      }
      await db.from("users").delete().eq("user_id", user_id);
      await db.auth.admin.deleteUser(user_id);
    }
    if (sectionId) await db.from("section").delete().eq("section_id", sectionId);
  });

  test("imports students from pasted CSV lines, refuses an unknown section, skips repeats", async ({ page }) => {
    await signIn(page, "coordinator");
    await page.goto("/coordinator/accounts");
    const form = formWith(page, "rows");
    await form.locator("[name=rows]").fill(LINES.join("\n"));
    await form.locator("[name=password]").fill(IMPORT_PASSWORD);
    const r = await submit(page, form.getByRole("button", { name: "Import" }));
    // The bad line is refused on its own; the other two are created.
    expect(r.ok).toBeNull();
    expect(r.error).toMatch(/^Created 2\./);
    expect(r.error).toContain(`${EMAILS[2]}: no section named "NO-SUCH-${RUN}" this term`);

    const one = await placementOf(EMAILS[0]);
    const two = await placementOf(EMAILS[1]);
    expect(one?.user).toMatchObject({ role: "student", status: "active" });
    expect(two?.user).toMatchObject({ role: "student", status: "active" });
    expect(await placementOf(EMAILS[2])).toBeNull();
    expect(one!.placement.section_id).toBeNull();
    expect(two!.placement.section_id).toBe(sectionId);

    // Running the same lines again skips the students already there.
    await page.goto("/coordinator/accounts");
    const again = formWith(page, "rows");
    await again.locator("[name=rows]").fill(LINES.slice(0, 2).join("\n"));
    await again.locator("[name=password]").fill(IMPORT_PASSWORD);
    const r2 = await submit(page, again.getByRole("button", { name: "Import" }));
    expect(r2.error, `server said: ${r2.error}`).toBeNull();
    expect(r2.ok).toBe("Created 0 student accounts. Skipped 2 already registered.");
    const { count } = await db.from("users").select("user_id", { count: "exact", head: true }).in("email", EMAILS);
    expect(count).toBe(2);
  });

  test("resets a password by hand; only the new one signs in", async ({ page, browser }) => {
    expect(await trySignIn(browser, EMAILS[0], IMPORT_PASSWORD), "the import password works first").toBe("signed in");

    await signIn(page, "coordinator");
    await page.goto(`/coordinator/accounts?role=student&q=${encodeURIComponent(EMAILS[0])}`);
    const row = page.locator("tr").filter({ hasText: EMAILS[0] });
    await row.getByText("Reset password").click();
    await row.getByLabel("New password").fill(NEW_PASSWORD);
    const r = await submit(page, row.getByRole("button", { name: "Set" }));
    expect(r.error, `server said: ${r.error}`).toBeNull();
    expect(r.ok).toBe("Password reset. Share the new temporary password with the user.");

    expect(await trySignIn(browser, EMAILS[0], NEW_PASSWORD)).toBe("signed in");
    expect(await trySignIn(browser, EMAILS[0], IMPORT_PASSWORD)).toBe("Wrong email or password.");
  });
});
