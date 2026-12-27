// OSPGE records (DUR-14, package 6, 2026-11-30): signed in as OSPGE staff, save an MOA and an internship
// posting for a synthetic company E2E-OSP-*. Companies as OSPGE are proven in lifecycle.spec.ts.
// afterAll deletes the posting, the MOA and the company.
import { expect, test } from "@playwright/test";
import { ACCOUNTS, db, formWith, signIn, submit } from "./helpers";

const COMPANY = `E2E-OSP-${Date.now().toString(36)}`;
const TITLE = `${COMPANY} Web Intern`;
let companyId: string | null = null;

async function auditedBy(action: string, entityId: string) {
  const { data } = await db.from("audit_log").select("actor_email").eq("action", action).eq("entity_id", entityId);
  return (data ?? []).map((r) => r.actor_email as string);
}

test.describe.configure({ mode: "serial" });

test.describe("OSPGE: MOA and posting", () => {
  test.beforeAll(async () => {
    const { data, error } = await db.from("hte_company").insert({ name: COMPANY, address: "Synthetic test address" }).select("hte_id").single();
    expect(error?.message ?? null).toBeNull();
    companyId = data!.hte_id as string;
  });

  test.afterAll(async () => {
    if (!companyId) return;
    await db.from("internship_posting").delete().eq("hte_id", companyId);
    await db.from("moa").delete().eq("hte_id", companyId);
    await db.from("hte_company").delete().eq("hte_id", companyId);
  });

  test("OSPGE saves an MOA and a posting for a company", async ({ page }) => {
    await signIn(page, "ospge");

    await page.goto("/coordinator/moa");
    const moaForm = page.locator("form:visible").filter({ has: page.getByRole("button", { name: "Add Memorandum of Agreement" }) });
    await moaForm.locator("[name=hte_id]").selectOption(companyId!);
    await moaForm.locator("[name=status]").selectOption("active");
    await moaForm.locator("[name=date_signed]").fill("2026-01-10");
    await moaForm.locator("[name=expiry_date]").fill("2028-01-10");
    const m = await submit(page, moaForm.getByRole("button", { name: "Add Memorandum of Agreement" }));
    expect(m.error, `server said: ${m.error}`).toBeNull();
    expect(m.ok).toBe("Memorandum of Agreement saved.");
    const { data: moas } = await db.from("moa").select("moa_id, status, expiry_date").eq("hte_id", companyId!);
    expect(moas).toEqual([expect.objectContaining({ status: "active", expiry_date: "2028-01-10" })]);
    expect(await auditedBy("moa.create", moas![0].moa_id as string)).toEqual([ACCOUNTS.ospge]);

    await page.goto("/coordinator/postings");
    const postForm = formWith(page, "title");
    await postForm.locator("[name=hte_id]").selectOption(companyId!);
    await postForm.locator("[name=title]").fill(TITLE);
    const p = await submit(page, postForm.getByRole("button", { name: "Publish posting" }));
    expect(p.error, `server said: ${p.error}`).toBeNull();
    expect(p.ok).toBe(`${TITLE} saved.`);
    const { data: posts } = await db.from("internship_posting").select("posting_id, title, status").eq("hte_id", companyId!);
    expect(posts).toEqual([expect.objectContaining({ title: TITLE, status: "open" })]);
    expect(await auditedBy("posting.create", posts![0].posting_id as string)).toEqual([ACCOUNTS.ospge]);
    await expect(page.getByText(TITLE).first()).toBeVisible();
  });
});
