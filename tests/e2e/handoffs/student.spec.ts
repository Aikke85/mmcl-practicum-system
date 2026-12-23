// Handoffs a student starts, proven by signing in as each receiver (docs/walkthrough/student.md, METHOD.md step 4).
// aike's OK covers later runs (CLAUDE.md 16). Each test deletes what it made and fails if a notice is left.
// Run against a local build: npx playwright test tests/e2e/handoffs/student.spec.ts
import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import { db, submit } from "../helpers";
import { actAs, deleteTestNotices, leftoverNotices, startHandoff } from "./handoff";

test.use({ actionTimeout: 15_000, navigationTimeout: 30_000 });

const SHOTS = "tour-shots/handoffs/student";
const ANDREA = "2099demo.andrea@live.mcl.edu.ph"; // BSIT, no request yet, not placed
const COMPANY = "Bayside Cloud Works"; // partner company with an active MOA
const RECIPIENT = "[walk-test] Recipient";

async function shot(page: Page, name: string) {
  fs.mkdirSync(SHOTS, { recursive: true });
  // The portal scrolls inside its own panel, so a full-page capture is mostly blank: take the screen.
  await page.screenshot({ path: `${SHOTS}/${name}.png` });
}

async function noticesFor(email: string, since: string) {
  const { data: u } = await db.from("users").select("user_id").eq("email", email).single();
  const { data } = await db.from("notification").select("title").eq("user_id", u!.user_id).gte("created_at", since);
  return (data ?? []).map((n) => n.title as string);
}

test("Student 7 endorsement: the request reaches the coordinators only, the letter reaches the student, the answer reaches the coordinator", async ({ page }) => {
  test.setTimeout(240_000);
  page.on("dialog", (d) => d.accept());
  const { data: me } = await db.from("users").select("user_id, name").eq("email", ANDREA).single();
  const { data: student } = await db.from("student").select("student_id").eq("user_id", me!.user_id).single();
  const { data: placement } = await db.from("placement").select("placement_id, status, hte_id").eq("student_id", student!.student_id).single();
  const before = { status: placement!.status, hte_id: placement!.hte_id };
  // Issuing takes the next letter number; cleanup puts the counter back so no real number is lost (D3).
  const year = Number(new Date().toLocaleString("en-US", { timeZone: "Asia/Manila", year: "numeric" }));
  const { data: counter } = await db.from("endorsement_counter").select("last_no").eq("year", year).maybeSingle();
  const since = await startHandoff();

  try {
    // 1. The student asks for a letter.
    await actAs(page, ANDREA);
    await page.goto("/student/endorsements");
    await page.getByRole("combobox", { name: "Company" }).fill(COMPANY);
    await page.getByRole("option", { name: COMPANY }).first().click();
    const location = page.locator(`input[name="company_address"]`);
    if (!(await location.inputValue())) await location.fill("Walk test street, Laguna");
    await page.locator(`input[name="recipient_name"]`).fill(RECIPIENT);
    const sent = await submit(page, page.getByRole("button", { name: "Send request" }));
    expect(sent.error).toBeNull();
    await expect(page.getByRole("region", { name: "Your requests" }).locator("li", { hasText: COMPANY }).getByText("Requested", { exact: true })).toBeVisible();
    await shot(page, "7-1-student-requested");

    // 2. Only the program's coordinators are told (aike, 2026-12-14), never the admin.
    expect(await noticesFor("2099mcoordinator@live.mcl.edu.ph", since)).toContain(`Endorsement request from ${me!.name}`);
    expect(await noticesFor("2099aadmin@live.mcl.edu.ph", since)).toEqual([]);

    // 3. The coordinator sees it and issues the letter.
    await actAs(page, "coordinator");
    await page.goto("/coordinator/endorsements");
    const card = page.locator("div", { hasText: `${me!.name}` }).filter({ hasText: COMPANY }).filter({ has: page.getByRole("button", { name: "Issue letter" }) }).last();
    await expect(card).toBeVisible();
    await shot(page, "7-2-coordinator-sees-request");
    const issued = await submit(page, card.getByRole("button", { name: "Issue letter" }));
    expect(issued.error).toBeNull();
    expect(issued.ok).toMatch(/^Letter END-\d{4}-\d{4} issued\.$/);

    // 4. The student is told and sees the letter, then reports the company's answer.
    expect((await noticesFor(ANDREA, since)).some((t) => t === `Your endorsement letter to ${COMPANY} is ready`)).toBe(true);
    await actAs(page, ANDREA);
    await page.goto("/student/endorsements");
    const row = page.getByRole("region", { name: "Your requests" }).locator("li", { hasText: COMPANY });
    await expect(row.getByText("Letter issued", { exact: true })).toBeVisible();
    await expect(row.getByRole("link", { name: "View letter" })).toBeVisible();
    await shot(page, "7-3-student-letter-issued");
    const answered = await submit(page, row.getByRole("button", { name: "Not accepted" }));
    expect(answered.error).toBeNull();
    await expect(row.getByText("Not accepted by company", { exact: true })).toBeVisible();

    // 5. The coordinator is told the answer and sees it on the page.
    expect(await noticesFor("2099mcoordinator@live.mcl.edu.ph", since)).toContain(`${me!.name} was not accepted by ${COMPANY}`);
    expect(await noticesFor("2099aadmin@live.mcl.edu.ph", since), "the admin is not told (aike 2026-12-14)").toEqual([]);
    await actAs(page, "coordinator");
    await page.goto("/coordinator/endorsements");
    await expect(page.getByText(me!.name).first()).toBeVisible();
    await shot(page, "7-4-coordinator-sees-answer");
  } finally {
    await db.from("student_hte_preference").delete().eq("placement_id", placement!.placement_id).eq("recipient_name", RECIPIENT);
    await db.from("placement").update(before).eq("placement_id", placement!.placement_id);
    if (counter) await db.from("endorsement_counter").update({ last_no: counter.last_no }).eq("year", year);
    await deleteTestNotices(since);
    expect(await leftoverNotices(since)).toBe(0);
  }
});

const PDF = "%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n";
const MARIA = "2099mcoordinator@live.mcl.edu.ph";
const GIAN = "2099gstudent@live.mcl.edu.ph";
const SUPERVISOR = "northpeak@example.com";
const ADVISER = "2099radviser@live.mcl.edu.ph";
const manilaToday = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });
const formFor = (page: Page, field: string, value: string) => page.locator("form", { has: page.locator(`input[name="${field}"][value="${value}"]`) });

test("Student 8 requirements: an upload reaches the coordinator, a return reaches the student with the remark", async ({ page }) => {
  test.setTimeout(240_000);
  const { data: me } = await db.from("users").select("user_id, name").eq("email", ANDREA).single();
  const { data: student } = await db.from("student").select("student_id").eq("user_id", me!.user_id).single();
  const { data: placement } = await db.from("placement").select("placement_id").eq("student_id", student!.student_id).single();
  const { data: stage } = await db.from("pre_deployment_stage").select("stage_id, stage_name").eq("stage_name", "Resume (CV)").single();
  const { count } = await db.from("student_stage_submission").select("*", { count: "exact", head: true }).eq("placement_id", placement!.placement_id).eq("stage_id", stage!.stage_id);
  expect(count, "Andrea has no upload for this document yet").toBe(0);
  const since = await startHandoff();
  try {
    // 1. The student uploads.
    await actAs(page, ANDREA);
    await page.goto("/student/requirements");
    const row = page.locator(`#doc-${stage!.stage_id}`);
    if ((await row.locator("details").first().getAttribute("open")) === null) await row.locator("summary").first().click();
    const form = formFor(page, "requirement_id", stage!.stage_id);
    await form.locator("input[type=file]").setInputFiles({ name: "walk-test-resume.pdf", mimeType: "application/pdf", buffer: Buffer.from(PDF) });
    const up = await submit(page, form.locator("button[type=submit]"));
    expect(up.error).toBeNull();
    expect(up.ok).toBe(`${stage!.stage_name} uploaded and waiting for review.`);
    await shot(page, "8-1-student-uploaded");

    // 2. The coordinator is told, sees it in Requirements and returns it with a remark.
    expect(await noticesFor(MARIA, since)).toContain(`${me!.name} submitted ${stage!.stage_name}`);
    expect(await noticesFor("2099aadmin@live.mcl.edu.ph", since), "the admin is not told (aike 2026-12-14)").toEqual([]);
    const { data: sub } = await db.from("student_stage_submission").select("submission_id").eq("placement_id", placement!.placement_id).eq("stage_id", stage!.stage_id).single();
    await actAs(page, "coordinator");
    await page.goto("/coordinator/requirements");
    const review = formFor(page, "submission_id", sub!.submission_id);
    await expect(review).toBeVisible();
    await shot(page, "8-2-coordinator-sees-upload");
    await review.locator("[name=remarks]").fill("[walk-test] The file is incomplete.");
    const back = await submit(page, review.locator("button[name=decision][value=rejected]"));
    expect(back.error).toBeNull();

    // 3. The student is told and sees the remark on the document.
    expect(await noticesFor(ANDREA, since)).toContain(`${stage!.stage_name} was returned for resubmission`);
    await actAs(page, ANDREA);
    await page.goto("/student/requirements");
    await expect(page.locator(`#doc-${stage!.stage_id}`)).toContainText("The file is incomplete.");
    await shot(page, "8-3-student-sees-return");
  } finally {
    const { data: rows } = await db.from("student_stage_submission").select("file_url").eq("placement_id", placement!.placement_id).eq("stage_id", stage!.stage_id);
    const files = (rows ?? []).map((r) => r.file_url as string).filter(Boolean);
    if (files.length) await db.storage.from("documents").remove(files);
    await db.from("student_stage_submission").delete().eq("placement_id", placement!.placement_id).eq("stage_id", stage!.stage_id);
    await deleteTestNotices(since);
    expect(await leftoverNotices(since)).toBe(0);
  }
});

/** Gian's placement, and the newest day (up to today) and week with nothing saved, so the test never touches his records. */
async function gianFree() {
  const { data: u } = await db.from("users").select("user_id, name").eq("email", GIAN).single();
  const { data: st } = await db.from("student").select("student_id").eq("user_id", u!.user_id).single();
  const { data: p } = await db.from("placement").select("placement_id, start_date").eq("student_id", st!.student_id).single();
  const { data: days } = await db.from("dtr").select("date").eq("placement_id", p!.placement_id);
  const { data: weeks } = await db.from("daily_journal").select("week_date").eq("placement_id", p!.placement_id);
  const taken = new Set((days ?? []).map((d) => d.date as string));
  const d = new Date(`${manilaToday()}T00:00:00Z`);
  while (taken.has(d.toISOString().slice(0, 10))) d.setUTCDate(d.getUTCDate() - 1);
  const monday = new Date(`${manilaToday()}T00:00:00Z`);
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  const week = monday.toISOString().slice(0, 10);
  if ((weeks ?? []).some((w) => w.week_date === week)) throw new Error(`Gian already has a journal for the week of ${week}.`);
  return { name: u!.name as string, placement: p!.placement_id as string, day: d.toISOString().slice(0, 10), week };
}

test("Student 9 time record: a saved day sends no notice, the supervisor sees it waiting, a rejection reaches the student", async ({ page }) => {
  test.setTimeout(240_000);
  const g = await gianFree();
  const since = await startHandoff();
  try {
    // 1. The student saves a day.
    await actAs(page, GIAN);
    await page.goto("/student/reports");
    await page.locator("input[name=date]").fill(g.day);
    await page.locator("input[name=time_in]").fill("08:00");
    await page.locator("input[name=time_out]").fill("17:00");
    const saved = await submit(page, page.getByRole("button", { name: "Save day" }));
    expect(saved.error).toBeNull();
    await shot(page, "9-1-student-saved-day");
    // 2. Nobody is told (the code sends no notice); the supervisor finds it on the trainee's page.
    expect(await leftoverNotices(since)).toBe(0);
    const { data: day } = await db.from("dtr").select("dtr_id, status").eq("placement_id", g.placement).eq("date", g.day).single();
    expect(day!.status).toBe("pending");
    await actAs(page, SUPERVISOR);
    await page.goto(`/hte/trainees/${g.placement}`);
    const review = page.locator(`#dtr-review-${day!.dtr_id}`);
    await expect(review).toBeVisible();
    await shot(page, "9-2-supervisor-sees-day");
    await review.getByLabel("Reason (needed to reject)").fill("[walk-test] Time out does not match the logbook.");
    const rejected = await submit(page, review.getByRole("button", { name: "Reject" }));
    expect(rejected.error).toBeNull();
    // 3. The student is told and sees the reason.
    expect((await noticesFor(GIAN, since)).some((t) => t.startsWith("Your time record for ") && t.endsWith(" was rejected"))).toBe(true);
    await actAs(page, GIAN);
    await page.goto("/student/reports");
    await expect(page.locator("main")).toContainText("Time out does not match the logbook.");
    await shot(page, "9-3-student-sees-rejection");
  } finally {
    await db.from("dtr").delete().eq("placement_id", g.placement).eq("date", g.day);
    await deleteTestNotices(since);
    expect(await leftoverNotices(since)).toBe(0);
  }
});

test("Student 10 journal: the supervisor is told, approves, the adviser is told, acknowledges, the student is told", async ({ page }) => {
  test.setTimeout(300_000);
  const g = await gianFree();
  const since = await startHandoff();
  try {
    // 1. The student submits this week's journal.
    await actAs(page, GIAN);
    await page.goto("/student/reports");
    await page.locator("input[name=week_date]").fill(g.week);
    await page.locator("textarea[name=content]").fill("[walk-test] Mon: set up the test server. Tue: wrote unit tests. Wed: fixed a bug.");
    const sent = await submit(page, page.getByRole("button", { name: "Submit journal" }));
    expect(sent.error).toBeNull();
    await shot(page, "10-1-student-submitted");
    // 2. The supervisor is told; the adviser is not yet (adviser walk A4: told after the supervisor approves).
    expect(await noticesFor(SUPERVISOR, since)).toContain(`${g.name} submitted a weekly journal`);
    expect(await noticesFor(ADVISER, since)).toEqual([]);
    const { data: j } = await db.from("daily_journal").select("journal_id").eq("placement_id", g.placement).eq("week_date", g.week).single();
    await actAs(page, SUPERVISOR);
    await page.goto(`/hte/trainees/${g.placement}`);
    const review = page.locator(`#journal-review-${j!.journal_id}`);
    await expect(review).toBeVisible();
    await shot(page, "10-2-supervisor-sees-journal");
    expect((await submit(page, review.getByRole("button", { name: "Approve" }))).error).toBeNull();
    // 3. The adviser is told, finds it and acknowledges it.
    expect(await noticesFor(ADVISER, since)).toContain(`${g.name}'s weekly journal is ready for your review`);
    await actAs(page, ADVISER);
    await page.goto(`/faculty/students/${g.placement}`);
    const ack = formFor(page, "journal_id", j!.journal_id);
    await expect(ack).toBeVisible();
    await shot(page, "10-3-adviser-sees-journal");
    expect((await submit(page, ack.getByRole("button", { name: "Acknowledge" }))).error).toBeNull();
    // 4. The student is told.
    expect((await noticesFor(GIAN, since)).some((t) => t.endsWith("was acknowledged"))).toBe(true);
    await actAs(page, GIAN);
    await page.goto("/student/reports");
    await shot(page, "10-4-student-sees-acknowledged");
  } finally {
    await db.from("daily_journal").delete().eq("placement_id", g.placement).eq("week_date", g.week);
    await deleteTestNotices(since);
    expect(await leftoverNotices(since)).toBe(0);
  }
});

const GABRIEL = "2099demo.gabriel@live.mcl.edu.ph"; // BSIT, deployed, has not rated his company

test("Student 11 rate your company: the adviser and the coordinator are told", async ({ page }) => {
  test.setTimeout(240_000);
  const { data: me } = await db.from("users").select("user_id, name").eq("email", GABRIEL).single();
  const { data: st } = await db.from("student").select("student_id").eq("user_id", me!.user_id).single();
  const { data: p } = await db.from("placement").select("placement_id").eq("student_id", st!.student_id).single();
  const { count } = await db.from("hte_evaluation").select("*", { count: "exact", head: true }).eq("placement_id", p!.placement_id);
  expect(count, "Gabriel has not rated yet").toBe(0);
  page.on("dialog", (d) => d.accept());
  const since = await startHandoff();
  try {
    await actAs(page, GABRIEL);
    await page.goto("/student/evaluation");
    // Answer every statement with 4 (radios are styled as buttons).
    const names = await page.locator('input[type=radio][name^="c_"]').evaluateAll((els) => [...new Set(els.map((e) => (e as HTMLInputElement).name))]);
    expect(names.length).toBeGreaterThan(0);
    for (const n of names) await page.locator(`input[name="${n}"][value="4"]`).evaluate((e: HTMLElement) => e.click());
    const sent = await submit(page, page.getByRole("button", { name: "Send my rating" }));
    expect(sent.error).toBeNull();
    expect(sent.ok).toBe("Thank you. Your rating was saved.");
    await shot(page, "11-1-student-rated");

    // Who was told: the adviser and the program's coordinators, not the admin (aike 2026-12-14).
    const title = `${me!.name} submitted the host evaluation`;
    const { data: told } = await db.from("notification").select("link, users!inner(email, role)").eq("title", title).gte("created_at", since);
    const roles = (told ?? []).map((n) => (n.users as unknown as { role: string }).role).sort();
    expect(roles).toContain("faculty");
    expect(roles).toContain("coordinator");
    expect(roles).not.toContain("admin");
    console.log(`Host evaluation notice went to: ${roles.join(", ")}`);
    // F3 (2026-12-14): each notice opens the student's page for that role.
    for (const n of told ?? []) {
      const role = (n.users as unknown as { role: string }).role;
      expect(n.link, `${role} link`).toBe(role === "faculty" ? `/faculty/students/${p!.placement_id}` : `/coordinator/students/${p!.placement_id}`);
    }
    expect(await noticesFor(MARIA, since)).toContain(title);
    // The coordinator clicks the notice in the bell and lands on the student's page.
    await actAs(page, "coordinator");
    await page.goto("/coordinator");
    await page.getByRole("button", { name: /^Notifications/ }).click();
    await page.getByRole("link", { name: new RegExp(title.replace(/[()]/g, "\\$&")) }).first().click();
    await expect(page).toHaveURL(new RegExp(`/coordinator/students/${p!.placement_id}`));
    await expect(page.locator("main")).toContainText(me!.name);
    await shot(page, "11-2-coordinator-student-page");
  } finally {
    await db.from("hte_evaluation").delete().eq("placement_id", p!.placement_id);
    await deleteTestNotices(since);
    expect(await leftoverNotices(since)).toBe(0);
  }
});
