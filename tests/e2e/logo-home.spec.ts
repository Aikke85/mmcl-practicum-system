// The logo at the top left goes to the role's home page (PLT-4, 2026-12-19). Read-only.
import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

for (const [role, from, home] of [
  ["student", "/student/companies", "/student"],
  ["adviser", "/faculty/visits", "/faculty"],
  ["coordinator", "/coordinator/partners", "/coordinator"],
  ["ospge", "/coordinator/postings", "/coordinator/moa"],
  ["admin", "/coordinator/settings", "/coordinator"],
  ["hte", "/profile", "/hte"],
] as const) {
  test(`${role}: the logo goes home`, async ({ page }) => {
    await signIn(page, role);
    await page.goto(from);
    await page.getByRole("link", { name: "Mapúa Malayan Colleges Laguna, home" }).click();
    await expect(page).toHaveURL((u) => u.pathname === home);
  });
}
