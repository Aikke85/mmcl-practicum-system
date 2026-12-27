// Handoffs a practicum adviser starts, proven by signing in as each receiver (docs/walkthrough/adviser.md, METHOD.md step 4).
// Overnight walks 2026-12-14 (aike: "do every user and every function"). Each test deletes what it made,
// puts back every row it changed, and fails if a notice is left.
// Run against a local build: npx playwright test tests/e2e/handoffs/adviser.spec.ts
import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import { db, submit, DEMO } from "../helpers";
import { actAs, deleteTestNotices, leftoverNotices, startHandoff } from "./handoff";

test.use({ actionTimeout: 15_000, navigationTimeout: 30_000 });

const SHOTS = "tour-shots/handoffs/adviser";
const GIAN = "2099gstudent@live.mcl.edu.ph";
const MARIA = "2099mcoordinator@live.mcl.edu.ph";
const ADMIN = "2099aadmin@live.mcl.edu.ph";
const manilaToday = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });

async function shot(page: Page, name: string) {
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: `${SHOTS}/${name}.png` });
}

async function noticesFor(email: string, since: string) {
  const { data: u } = await db.from("users").select("user_id").eq("email", email).single();
  const { data } = await db.from("notification").select("title, body, link").eq("user_id", u!.user_id).gte("created_at", since);
  return data ?? [];
}

/** This week's Monday (Manila), when Gian has no journal for it, so the test never touches his records. */
async function gianFreeWeek() {
  const monday = new Date(`${manilaToday()}T00:00:00Z`);
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  const week = monday.toISOString().slice(0, 10);
  const { count } = await db.from("daily_journal").select("*", { count: "exact", head: true }).eq("placement_id", DEMO.gian).eq("week_date", week);
  if (count) throw new Error(`Gian already has a journal for the week of ${week}.`);
  return week;
}

test("Adviser 5 journal return: the student is told which week and sees the remark", async ({ page }) => {
  test.setTimeout(240_000);
  const week = await gianFreeWeek();
  // Setup, not the handoff: a week the supervisor already approved (the student → supervisor part is Student 10).
  const { data: j, error } = await db
    .from("daily_journal")
    .insert({ placement_id: DEMO.gian, week_date: week, content: "[walk-test] Mon: set up the server. Tue: wrote tests.", status: "submitted", rep_status: "approved", verified_by_rep: true, rep_reviewed_at: new Date().toISOString() })
    .select("journal_id")
    .single();
  expect(error).toBeNull();
  const since = await startHandoff();
  try {
    await actAs(page, "adviser");
    await page.goto(`/faculty/students/${DEMO.gian}`);
    const form = page.locator("form", { has: page.locator(`input[name="journal_id"][value="${j!.journal_id}"]`) });
    await expect(form.getByRole("button", { name: "Acknowledge" })).toBeVisible();
    await form.locator("[name=remarks]").fill("[walk-test] Add what you learned on Tuesday.");
    await shot(page, "5-1-adviser-returns-week");
    const back = await submit(page, form.getByRole("button", { name: "Return" }));
    expect(back.error).toBeNull();
    expect(back.ok).toBe("Journal returned to the student.");

    const told = await noticesFor(GIAN, since);
    expect(told.some((n) => /^Your journal for the week of .+ was returned$/.test(n.title) && n.link === "/student/reports")).toBe(true);
    await actAs(page, GIAN);
    await page.goto("/student/reports");
    await expect(page.locator("main")).toContainText("Add what you learned on Tuesday.");
    await shot(page, "5-2-student-sees-remark");
  } finally {
    await db.from("daily_journal").delete().eq("journal_id", j!.journal_id);
    await deleteTestNotices(since);
    expect(await leftoverNotices(since)).toBe(0);
  }
});

test("Adviser 6 company visit: no notice is sent; the coordinator sees the visit on the student's page", async ({ page }) => {
  test.setTimeout(240_000);
  const OBS = "[walk-test] Met the student and the supervisor; the training plan is on track.";
  const since = await startHandoff();
  try {
    await actAs(page, "adviser");
    await page.goto(`/faculty/students/${DEMO.gian}`);
    const form = page.locator("form", { has: page.locator("[name=observations]") });
    await form.locator("[name=visit_date]").fill(manilaToday());
    await form.locator("[name=mode]").selectOption("online");
    await form.locator("[name=observations]").fill(OBS);
    const saved = await submit(page, form.getByRole("button", { name: "Save visit" }));
    expect(saved.error).toBeNull();
    expect(saved.ok).toBe("Visit logged.");
    await shot(page, "6-1-adviser-logged-visit");
    // The code sends no notice for a visit.
    expect(await leftoverNotices(since)).toBe(0);

    await actAs(page, "coordinator");
    await page.goto(`/coordinator/students/${DEMO.gian}`);
    await expect(page.locator("main")).toContainText("Met the student and the supervisor; the training plan is on track.");
    await shot(page, "6-2-coordinator-sees-visit");
  } finally {
    await db.from("progress_report").delete().eq("placement_id", DEMO.gian).like("remarks", "[walk-test]%");
    await deleteTestNotices(since);
    expect(await leftoverNotices(since)).toBe(0);
  }
});

test("Adviser 7 P/F/C evaluation: the coordinator is told, the notice opens the student, the result shows there", async ({ page }) => {
  test.setTimeout(240_000);
  page.on("dialog", (d) => d.accept());
  const { data: before } = await db.from("placement").select("adviser_eval, adviser_eval_notes, adviser_eval_enc, adviser_eval_at, updated_at").eq("placement_id", DEMO.gian).single();
  const { data: gian } = await db.from("users").select("name").eq("email", GIAN).single();
  const since = await startHandoff();
  try {
    await actAs(page, "adviser");
    await page.goto(`/faculty/students/${DEMO.gian}`);
    const form = page.locator("form", { has: page.locator("[name=adviser_eval]") });
    await form.locator("[name=adviser_eval]").selectOption("C");
    await form.locator("[name=adviser_eval_notes]").fill("[walk-test] Hours not complete yet.");
    const sent = await submit(page, form.getByRole("button", { name: before!.adviser_eval_enc || before!.adviser_eval ? "Update" : "Submit" }));
    expect(sent.error).toBeNull();
    expect(sent.ok).toBe("Evaluation submitted to the coordinator.");
    await shot(page, "7-1-adviser-sent-evaluation");

    const title = `Adviser evaluation submitted for ${gian!.name}`;
    const toMaria = (await noticesFor(MARIA, since)).find((n) => n.title === title);
    expect(toMaria?.link).toBe(`/coordinator/students/${DEMO.gian}`);
    // The program's coordinators are told, not the admin (aike 2026-12-14).
    expect((await noticesFor(ADMIN, since)).some((n) => n.title === title), "the admin is not told").toBe(false);

    await actAs(page, "coordinator");
    await page.goto(toMaria!.link!);
    await expect(page.locator("main")).toContainText("Hours not complete yet.");
    await shot(page, "7-2-coordinator-sees-result");
  } finally {
    await db.from("placement").update(before!).eq("placement_id", DEMO.gian);
    await deleteTestNotices(since);
    expect(await leftoverNotices(since)).toBe(0);
  }
});

test("Adviser 9 announcement: every advisee is told and sees it; the adviser sees it under Sent", async ({ page }) => {
  test.setTimeout(240_000);
  page.on("dialog", (d) => d.accept());
  const TITLE = "[walk-test] Company visit schedule";
  const since = await startHandoff();
  try {
    await actAs(page, "adviser");
    await page.goto("/faculty/announcements");
    await page.locator("[name=title]").fill(TITLE);
    await page.locator("[name=body]").fill("I will visit NorthPeak on Thursday.");
    const sent = await submit(page, page.getByRole("button", { name: "Send" }));
    expect(sent.error).toBeNull();
    expect(sent.ok).toMatch(/^Sent to \d+ advisees?\.$/);
    const n = Number(sent.ok!.match(/\d+/)![0]);

    // Who got it: exactly the adviser's advisees this term (students only).
    const { data: told } = await db.from("notification").select("users!inner(email, role)").eq("title", TITLE).gte("created_at", since);
    const roles = new Set((told ?? []).map((t) => (t.users as unknown as { role: string }).role));
    expect(told?.length).toBe(n);
    expect([...roles]).toEqual(["student"]);
    await expect(page.getByText(TITLE)).toBeVisible();
    await shot(page, "9-1-adviser-sent");

    // Announcements are under the bell since aike's Home verdict (g), 2026-12-13, not on Home: the bell's "See all updates".
    await actAs(page, GIAN);
    await page.goto("/student");
    await page.getByRole("button", { name: /notification/i }).first().click();
    await shot(page, "9-2-student-bell");
    await page.goto("/student/updates");
    await expect(page.locator("main")).toContainText(TITLE);
    await shot(page, "9-2-student-sees-announcement");
  } finally {
    await db.from("announcement").delete().eq("title", TITLE);
    await deleteTestNotices(since);
    expect(await leftoverNotices(since)).toBe(0);
  }
});
