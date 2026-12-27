// Pre-practicum gaps (package 3, 2026-11-30): PRE-1 qualified mark and filter, PRE-3 optional scan on a
// ticked step, PRE-8 the student's "not accepted" answer and the coordinator's not-accepted list.
// It works on the demo student Gian. afterAll puts back Gian's qualified mark, unticks the step it ticked,
// and deletes the synthetic company E2E-PRE-*, its endorsement and the notifications about it.
import { expect, test } from "@playwright/test";
import { DEMO, db, signIn, submit } from "./helpers";

const { gian } = DEMO;
const COMPANY = `E2E-PRE-${Date.now().toString(36)}`;
const PDF = Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n");

let qualifiedBefore: { qualified_at: string | null; qualified_by: string | null } | null = null;
let stepTicked: string | null = null; // stage_id this test ticked
let companyId: string | null = null;

/** An active manual step (no file, no automatic rule) of Gian's program that is not ticked yet. */
async function untickedManualStep() {
  const { data: p } = await db.from("placement").select("student_id").eq("placement_id", gian).single();
  const { data: s } = await db.from("student").select("program_id").eq("student_id", p!.student_id).single();
  const { data: stages } = await db.from("pre_deployment_stage").select("stage_id, stage_name, program_id, requires_file, auto_key, active").eq("active", true).eq("requires_file", false).is("auto_key", null);
  const { data: subs } = await db.from("student_stage_submission").select("stage_id").eq("placement_id", gian);
  const done = new Set((subs ?? []).map((r) => r.stage_id as string));
  const step = (stages ?? []).find((t) => (!t.program_id || t.program_id === s!.program_id) && !done.has(t.stage_id as string));
  if (!step) throw new Error("Need an unticked manual checklist step for Gian in the demo data.");
  return { id: step.stage_id as string, title: step.stage_name as string };
}

test.describe.configure({ mode: "serial" });

test.describe("pre-practicum gaps", () => {
  test.beforeAll(async () => {
    const { data } = await db.from("placement").select("qualified_at, qualified_by").eq("placement_id", gian).single();
    qualifiedBefore = data as typeof qualifiedBefore;
  });

  test.afterAll(async () => {
    if (qualifiedBefore) await db.from("placement").update(qualifiedBefore).eq("placement_id", gian);
    if (stepTicked) {
      const { data } = await db.from("student_stage_submission").select("file_url").eq("placement_id", gian).eq("stage_id", stepTicked);
      const paths = (data ?? []).map((r) => r.file_url as string | null).filter((x): x is string => Boolean(x));
      if (paths.length) await db.storage.from("documents").remove(paths);
      await db.from("student_stage_submission").delete().eq("placement_id", gian).eq("stage_id", stepTicked);
    }
    if (companyId) {
      await db.from("student_hte_preference").delete().eq("hte_id", companyId);
      await db.from("hte_company").delete().eq("hte_id", companyId);
    }
    await db.from("notification").delete().like("title", `%${COMPANY}%`);
  });

  test("PRE-1: the coordinator marks Gian qualified, filters by it, and undoes it", async ({ page }) => {
    await db.from("placement").update({ qualified_at: null, qualified_by: null }).eq("placement_id", gian);
    await signIn(page, "coordinator");
    await page.goto(`/coordinator/students/${gian}`);
    const r = await submit(page, page.getByRole("button", { name: "Mark qualified" }));
    expect(r.error, `server said: ${r.error}`).toBeNull();
    expect(r.ok).toBe("Marked 1 student qualified.");
    await expect(page.getByText(/Qualified for the practicum since/)).toBeVisible();
    const { data } = await db.from("placement").select("qualified_at").eq("placement_id", gian).single();
    expect(data!.qualified_at).toBeTruthy();

    // The Students list filters on it, both ways.
    await page.goto("/coordinator/students?qualified=yes");
    await expect(page.getByRole("link", { name: /^Gian Student/ }).first()).toBeVisible();
    await page.goto("/coordinator/students?qualified=no");
    await expect(page.getByRole("link", { name: /^Gian Student/ })).toHaveCount(0);

    // Undo with the ticked-students toolbar.
    await page.goto("/coordinator/students?qualified=yes");
    await page.getByRole("checkbox", { name: /^Select Gian Student/ }).check();
    page.once("dialog", (d) => d.accept());
    const undo = await submit(page, page.getByRole("button", { name: "Undo qualified" }));
    expect(undo.error, `server said: ${undo.error}`).toBeNull();
    expect(undo.ok).toBe("Removed the qualified mark from 1 student.");
    const { data: after } = await db.from("placement").select("qualified_at").eq("placement_id", gian).single();
    expect(after!.qualified_at).toBeNull();
  });

  test("PRE-3: a ticked step takes an optional scan that staff and the student can open", async ({ page, browser }) => {
    const step = await untickedManualStep();
    await signIn(page, "coordinator");
    await page.goto(`/coordinator/students/${gian}`);
    const tick = await submit(page, page.getByRole("button", { name: `Mark as done: ${step.title}` }));
    expect(tick.error, `server said: ${tick.error}`).toBeNull();
    stepTicked = step.id;

    // Other ticked steps have their own "Attach scan": work inside this step's row only.
    const item = page.locator("li").filter({ has: page.getByLabel(`Scan for ${step.title}`) });
    await item.getByText("Attach scan (optional)").click();
    await item.getByLabel(`Scan for ${step.title}`).setInputFiles({ name: "clearance.pdf", mimeType: "application/pdf", buffer: PDF });
    const attach = await submit(page, item.getByRole("button", { name: "Attach", exact: true }));
    expect(attach.error, `server said: ${attach.error}`).toBeNull();
    expect(attach.ok).toBe(`Scan attached to ${step.title}.`);
    const { data: saved } = await db.from("student_stage_submission").select("submission_id, status, file_url, file_name").eq("placement_id", gian).eq("stage_id", step.id);
    expect(saved, "the tick row holds the scan").toEqual([expect.objectContaining({ status: "approved", file_name: "clearance.pdf", file_url: expect.any(String) })]);

    const link = page.getByRole("link", { name: `View scan: ${step.title}` });
    await expect(link).toBeVisible();
    const href = (await link.getAttribute("href"))!;
    const staff = await page.request.get(href);
    expect(staff.status()).toBe(200);
    expect(staff.headers()["content-type"]).toContain("application/pdf");
    // Stored encrypted: the bucket holds ciphertext, not the PDF.
    const { data: row } = await db.from("student_stage_submission").select("file_url, file_hmac").eq("placement_id", gian).eq("stage_id", step.id).single();
    expect(row!.file_hmac).toBeTruthy();
    const { data: blob } = await db.storage.from("documents").download(row!.file_url as string);
    expect(Buffer.from(await blob!.arrayBuffer()).subarray(0, 4).toString()).not.toBe("%PDF");

    // The student opens their own scan.
    const ctx = await browser.newContext();
    const student = await ctx.newPage();
    await signIn(student, "student");
    expect((await student.request.get(href)).status()).toBe(200);
    await ctx.close();

    // Unticking removes the tick and its scan; it asks first because a scan is attached (walk finding C5).
    page.once("dialog", (d) => d.accept());
    const untick = await submit(page, page.getByRole("button", { name: `Mark as not done: ${step.title}` }));
    expect(untick.error, `server said: ${untick.error}`).toBeNull();
    const { data: left } = await db.from("student_stage_submission").select("submission_id").eq("placement_id", gian).eq("stage_id", step.id);
    expect(left).toHaveLength(0);
    const { data: gone } = await db.storage.from("documents").download(row!.file_url as string);
    expect(gone).toBeNull();
    stepTicked = null;
  });

  test("PRE-8: Gian reports 'not accepted' and appears on the coordinator's not-accepted list", async ({ page }) => {
    const { data: company } = await db.from("hte_company").insert({ name: COMPANY, address: "Synthetic test address" }).select("hte_id").single();
    companyId = company!.hte_id as string;
    const { data: ranks } = await db.from("student_hte_preference").select("rank").eq("placement_id", gian);
    const rank = Math.max(0, ...(ranks ?? []).map((r) => Number(r.rank))) + 1;
    const { error } = await db.from("student_hte_preference").insert({
      placement_id: gian,
      hte_id: companyId,
      rank,
      source: "student",
      status: "issued",
      reference_no: COMPANY,
      recipient_name: "Test Recipient",
      issued_at: new Date().toISOString(),
    });
    expect(error?.message ?? null).toBeNull();

    await signIn(page, "student");
    await page.goto("/student/endorsements");
    const item = page.locator("li").filter({ hasText: COMPANY });
    page.once("dialog", (d) => d.accept());
    const r = await submit(page, item.getByRole("button", { name: "Not accepted" }));
    expect(r.error, `server said: ${r.error}`).toBeNull();
    const { data: saved } = await db.from("student_hte_preference").select("status, answered_at").eq("hte_id", companyId).single();
    expect(saved!.status).toBe("not_accepted");
    expect(saved!.answered_at).toBeTruthy();

    await signIn(page, "coordinator");
    await page.goto("/coordinator/endorsements");
    const list = page.getByRole("region", { name: "Not accepted by the company" });
    const row = list.getByRole("row").filter({ hasText: COMPANY });
    await expect(row).toBeVisible();
    await expect(row.getByText(/^Gian Student/)).toBeVisible();
  });
});
