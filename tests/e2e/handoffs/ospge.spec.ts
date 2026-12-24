// Handoffs the OSPGE starts, proven by signing in as the receiver (docs/walkthrough/ospge.md, METHOD.md step 4).
// Overnight walks 2026-12-14 (aike: "do every user and every function"). The OSPGE's actions send no notices
// (app/companies-actions.ts); what they hand over is data the students and coordinators read.
// Company and MOA saves run on a synthetic "[walk-test]" company only (OQ1, aike's delegation 2026-12-14), never on a real
// partner. Run against a local build: npx playwright test tests/e2e/handoffs/ospge.spec.ts
import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import { db, submit, formWith } from "../helpers";
import { actAs, leftoverNotices, startHandoff } from "./handoff";

test.use({ actionTimeout: 15_000, navigationTimeout: 30_000 });

const SHOTS = "tour-shots/handoffs/ospge";
const ANDREA = "2099demo.andrea@live.mcl.edu.ph";
const BAYSIDE = "aa418ae4-cd2d-4eb2-b53f-761ff73dfcb7"; // active MOA
const TITLE = "[walk-test] Cloud Support Intern";

async function shot(page: Page, name: string) {
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: `${SHOTS}/${name}.png` });
}

test("OSPGE 4 publish a posting: no notice is sent; a student finds it under Companies", async ({ page }) => {
  test.setTimeout(240_000);
  const since = await startHandoff();
  try {
    await actAs(page, "ospge");
    await page.goto("/coordinator/postings");
    const form = formWith(page, "title");
    await form.locator("[name=hte_id]").selectOption(BAYSIDE);
    await form.locator("[name=title]").fill(TITLE);
    await form.locator("[name=description]").fill("[walk-test] Help the support desk with cloud accounts.");
    await shot(page, "4-1-ospge-publishes");
    const back = await submit(page, form.getByRole("button", { name: "Publish posting" }));
    expect(back.error).toBeNull();
    expect(back.ok).toBe(`${TITLE} saved.`);
    expect(await leftoverNotices(since)).toBe(0); // no one is notified of a new posting

    await actAs(page, ANDREA);
    await page.goto(`/student/companies?q=${encodeURIComponent("Cloud Support Intern")}`);
    await expect(page.locator("main")).toContainText(TITLE);
    await shot(page, "4-2-student-finds-posting");
  } finally {
    await db.from("internship_posting").delete().eq("title", TITLE);
    expect(await leftoverNotices(since)).toBe(0);
  }
});

// OQ1 (aike's delegation, 2026-12-14: yes). A synthetic company and its MOA, seen by a student and the coordinator.
// The MOA form stores a link, not a file, so nothing reaches storage; the test checks that and deletes every row.
test("OSPGE 2+3 add a company and its MOA: a student finds it under Companies, the coordinator under Partner companies", async ({ page }) => {
  test.setTimeout(240_000);
  const COMPANY = "[walk-test] Lakeside Data Works";
  const since = await startHandoff();
  let companyId: string | null = null;
  try {
    await actAs(page, "ospge");
    await page.goto("/coordinator/companies");
    const form = formWith(page, "name");
    await form.locator("[name=name]").fill(COMPANY);
    await form.locator("[name=industry]").fill("Information technology");
    await form.locator("[name=city]").fill("Santa Rosa");
    await form.locator("[name=description]").fill("[walk-test] Synthetic company for the OSPGE handoff test.");
    const added = await submit(page, form.getByRole("button", { name: "Add company" }));
    expect(added.error).toBeNull();
    const { data: company } = await db.from("hte_company").select("hte_id").eq("name", COMPANY).single();
    companyId = company!.hte_id as string;

    await page.goto("/coordinator/moa");
    const moaForm = page.locator("form:visible").filter({ has: page.getByRole("button", { name: "Add Memorandum of Agreement" }) });
    await moaForm.locator("[name=hte_id]").selectOption(companyId);
    await moaForm.locator("[name=status]").selectOption("active");
    await moaForm.locator("[name=date_signed]").fill("2026-12-01");
    await moaForm.locator("[name=expiry_date]").fill("2028-12-01");
    await shot(page, "2-1-ospge-adds-moa");
    const moa = await submit(page, moaForm.getByRole("button", { name: "Add Memorandum of Agreement" }));
    expect(moa.error).toBeNull();
    expect(moa.ok).toBe("Memorandum of Agreement saved.");
    const { data: moas } = await db.from("moa").select("status, document_url").eq("hte_id", companyId);
    expect(moas).toEqual([{ status: "active", document_url: null }]);
    expect(await leftoverNotices(since)).toBe(0); // the OSPGE's saves notify no one

    await actAs(page, ANDREA);
    await page.goto(`/student/companies?q=${encodeURIComponent("Lakeside Data Works")}`);
    await expect(page.locator("main")).toContainText(COMPANY);
    await shot(page, "2-2-student-finds-company");

    await actAs(page, "coordinator");
    await page.goto(`/coordinator/partners?q=${encodeURIComponent("Lakeside Data Works")}`);
    await expect(page.locator("main")).toContainText(COMPANY);
    await shot(page, "2-3-coordinator-sees-partner");
  } finally {
    const { data: rows } = await db.from("hte_company").select("hte_id").like("name", "[walk-test]%");
    for (const r of rows ?? []) {
      await db.from("internship_posting").delete().eq("hte_id", r.hte_id);
      await db.from("moa").delete().eq("hte_id", r.hte_id);
      await db.from("hte_company").delete().eq("hte_id", r.hte_id);
    }
    const { count } = await db.from("hte_company").select("hte_id", { count: "exact", head: true }).like("name", "[walk-test]%");
    expect(count).toBe(0);
    if (companyId) {
      const { count: moaLeft } = await db.from("moa").select("moa_id", { count: "exact", head: true }).eq("hte_id", companyId);
      expect(moaLeft).toBe(0);
    }
    expect(await leftoverNotices(since)).toBe(0);
  }
});
