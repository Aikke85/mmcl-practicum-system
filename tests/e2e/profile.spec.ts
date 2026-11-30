// Profiles for every role (package 4, DUR-16, 2026-11-30). Each staff role and the company supervisor opens
// /profile, sees its own account, saves a contact number and sees it again after a reload; the database holds
// an encrypted token, not the number. A student is sent to /student/profile. afterAll puts every number back.
import { expect, test } from "@playwright/test";
import { ACCOUNTS, db, signIn, submit, type Role } from "./helpers";

const STAFF: { role: Role; label: string }[] = [
  { role: "adviser", label: "Practicum Adviser" },
  { role: "coordinator", label: "Practicum Coordinator" },
  { role: "admin", label: "Administrator" },
  { role: "ospge", label: "OSPGE Staff" },
  { role: "hte", label: "Company Supervisor" },
];

const before = new Map<string, string | null>(); // user_id -> phone_enc before the run

async function userRow(role: Role) {
  const { data } = await db.from("users").select("user_id, name, phone_enc").eq("email", ACCOUNTS[role]).single();
  return data as { user_id: string; name: string; phone_enc: string | null };
}

test.describe.configure({ mode: "serial" });

test.describe("profiles for every role", () => {
  test.beforeAll(async () => {
    for (const { role } of STAFF) {
      const u = await userRow(role);
      before.set(u.user_id, u.phone_enc);
    }
  });

  test.afterAll(async () => {
    for (const [id, phone_enc] of before) await db.from("users").update({ phone_enc }).eq("user_id", id);
  });

  for (const { role, label } of STAFF) {
    test(`${role}: opens Profile from the menu, saves a contact number, sees it after reload`, async ({ page }) => {
      const u = await userRow(role);
      const number = `+63 917 ${String(Date.now()).slice(-7)}`;
      await signIn(page, role);
      await page.getByRole("link", { name: "Profile" }).first().click();
      await page.waitForURL("**/profile");
      await expect(page.getByRole("heading", { name: "Your account" })).toBeVisible();
      const account = page.locator("dl");
      await expect(account).toContainText(u.name);
      await expect(account).toContainText(ACCOUNTS[role]);
      await expect(account).toContainText(label);

      await page.fill('input[name="phone"]', number);
      const r = await submit(page, page.getByRole("button", { name: "Save contact number" }));
      expect(r.error, `server said: ${r.error}`).toBeNull();
      expect(r.ok).toBe("Contact number saved.");
      await page.goto("/profile");
      await expect(page.locator('input[name="phone"]')).toHaveValue(number);

      const after = await userRow(role);
      expect(after.phone_enc).toBeTruthy();
      expect(after.phone_enc).not.toContain(number.slice(-7));
    });
  }

  test("a bad number is refused and an empty field removes the number", async ({ page }) => {
    await signIn(page, "adviser");
    await page.goto("/profile");
    await page.fill('input[name="phone"]', "call me");
    const bad = await submit(page, page.getByRole("button", { name: "Save contact number" }));
    expect(bad.error).toBe("Use digits, spaces and + ( ) - only, at most 40 characters.");

    await page.goto("/profile");
    await page.fill('input[name="phone"]', "");
    const cleared = await submit(page, page.getByRole("button", { name: "Save contact number" }));
    expect(cleared.ok).toBe("Contact number removed.");
    expect((await userRow("adviser")).phone_enc).toBeNull();
  });

  test("a student is sent to their own profile page", async ({ page }) => {
    await signIn(page, "student");
    await page.goto("/profile");
    await page.waitForURL("**/student/profile");
    await expect(page.getByRole("heading", { name: "Your school record" })).toBeVisible();
  });
});
