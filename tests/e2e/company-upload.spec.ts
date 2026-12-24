// Partner company list upload (DUR-14): OSPGE previews, saves and re-uploads a CSV of synthetic companies
// ("E2E-LIST-*"). The preview must save nothing. Other roles are refused. afterAll deletes the rows.
import { expect, test, type Page } from "@playwright/test";
import { db, signIn, submit } from "./helpers";

const TAG = `E2E-LIST-${Date.now().toString(36)}`;
const HEAD = "company_name,nature_of_engagement,moa_expiry_date,city,skills";

async function recorded() {
  const { data } = await db.from("hte_company").select("hte_id,name,city,skill_tags,moa(status,expiry_date)").like("name", `${TAG}%`).order("name");
  return data ?? [];
}

async function preview(page: Page, lines: string[]) {
  await page.goto("/coordinator/companies/upload");
  await page.locator("input[type=file]").setInputFiles({ name: "list.csv", mimeType: "text/csv", buffer: Buffer.from(`\uFEFF${[HEAD, ...lines].join("\r\n")}\r\n`) });
  await page.getByRole("button", { name: "Preview" }).click();
  await expect(page.getByText("Preview of list.csv")).toBeVisible();
}

test.describe.configure({ mode: "serial" });

test.describe("OSPGE: company list upload", () => {
  test.afterAll(async () => {
    const ids = (await recorded()).map((c) => c.hte_id as string);
    if (!ids.length) return;
    await db.from("moa").delete().in("hte_id", ids);
    await db.from("hte_company").delete().in("hte_id", ids);
    expect(await recorded()).toEqual([]);
  });

  test("preview saves nothing; saving adds companies with their MOA; a second upload updates without duplicates", async ({ page }) => {
    await signIn(page, "ospge");
    await page.goto("/coordinator/companies");
    await page.getByRole("link", { name: "Upload a list" }).click();
    await expect(page.getByText("Columns in the file")).toBeVisible();
    const template = await page.request.get("/coordinator/companies/template");
    expect(template.status()).toBe(200);
    expect(await template.text()).toContain("company_name,nature_of_engagement,moa_expiry_date");

    const first = [`"${TAG} A, Inc.",Internship,2028-03-14,Cabuyao,"web, sql"`, `${TAG} B,"Internship, Research",Upon termination,,`, `${TAG} C,Research,2028-01-01,,`, `${TAG} D,Internship,3/14/2028,,`, `${TAG} E,Internship,2020-01-01,,`, `${TAG} b,Internship,2028-01-01,,`];
    await preview(page, first);
    await expect(page.getByText(/3 new, 0 updated, 0 no change, 1 not for internships, 1 duplicate, 1 with errors/)).toBeVisible();
    expect(await recorded()).toEqual([]);

    await page.getByRole("button", { name: "Save 3 companies" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved: 3 new" })).toBeVisible();
    const rows = await recorded();
    expect(rows.map((r) => [r.name, r.city, r.skill_tags, r.moa])).toEqual([
      [`${TAG} A, Inc.`, "Cabuyao", ["web", "sql"], [{ status: "active", expiry_date: "2028-03-14" }]],
      [`${TAG} B`, null, [], [{ status: "active", expiry_date: null }]],
      [`${TAG} E`, null, [], [{ status: "active", expiry_date: "2020-01-01" }]],
    ]);

    await preview(page, [`"${TAG} A, Inc.",Internship,2028-03-14,,`, `${TAG} b,Internship,Upon termination,Calamba,`, `${TAG} E,Internship,2029-01-01,,`]);
    await expect(page.getByText(/0 new, 2 updated, 1 no change/)).toBeVisible();
    await page.getByRole("button", { name: "Save 2 companies" }).click();
    await expect(page.getByRole("status").filter({ hasText: "2 updated" })).toBeVisible();
    const again = await recorded();
    expect(again.map((r) => [r.city, r.moa])).toEqual([
      ["Cabuyao", [{ status: "active", expiry_date: "2028-03-14" }]],
      ["Calamba", [{ status: "active", expiry_date: null }]],
      [null, [{ status: "active", expiry_date: "2029-01-01" }]],
    ]);
  });

  // Each row builds its edit form when opened (2026-12-19); it must still save, with the row's own values in it.
  test("a company and its MOA are still edited from their rows", async ({ page }) => {
    await signIn(page, "ospge");
    await page.goto(`/coordinator/companies?q=${TAG}`);
    const company = page.getByRole("row").filter({ hasText: `${TAG} B` });
    await company.locator("summary").click();
    await expect(company.locator("[name=city]")).toHaveValue("Calamba");
    await company.locator("[name=city]").fill("Los Baños");
    expect((await submit(page, company.getByRole("button", { name: "Save changes" }))).ok).toContain("saved");

    await page.goto("/coordinator/moa");
    await page.getByLabel("Search Memoranda of Agreement").fill(`${TAG} B`);
    await page.getByRole("button", { name: "Search" }).click();
    const moa = page.getByRole("row").filter({ hasText: `${TAG} B` });
    await moa.locator("summary").click();
    await expect(moa.locator("[name=hte_id] option:checked")).toHaveText(`${TAG} B`);
    await moa.locator("[name=expiry_date]").fill("2031-01-01");
    expect((await submit(page, moa.getByRole("button", { name: "Save Memorandum of Agreement" }))).ok).toBe("Memorandum of Agreement saved.");
    expect(new URL(page.url()).searchParams.get("q")).toBe(`${TAG} B`); // back to the same search
    const b = (await recorded()).find((c) => c.name === `${TAG} B`);
    expect([b?.city, b?.moa]).toEqual(["Los Baños", [{ status: "active", expiry_date: "2031-01-01" }]]);
  });

  for (const role of ["coordinator", "student"] as const) {
    test(`a ${role} can't open the upload page or the template`, async ({ page }) => {
      await signIn(page, role);
      expect((await page.request.get("/coordinator/companies/template")).status()).toBe(403);
      await page.goto("/coordinator/companies/upload");
      await expect(page).not.toHaveURL(/companies\/upload/);
    });
  }
});
