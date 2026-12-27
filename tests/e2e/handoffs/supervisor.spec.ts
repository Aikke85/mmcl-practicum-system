// Handoffs a company supervisor starts, proven by signing in as each receiver (docs/walkthrough/supervisor.md, METHOD.md step 4).
// Overnight walks 2026-12-14 (aike: "do every user and every function"). Each test deletes what it made,
// puts back every row it changed, and fails if a notice is left. Gian is the supervisor's only trainee.
// Run against a local build: npx playwright test tests/e2e/handoffs/supervisor.spec.ts
import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import { db, submit, DEMO } from "../helpers";
import { actAs, deleteTestNotices, leftoverNotices, startHandoff } from "./handoff";

test.use({ actionTimeout: 15_000, navigationTimeout: 30_000 });

const SHOTS = "tour-shots/handoffs/supervisor";
const GIAN = "2099gstudent@live.mcl.edu.ph";
const RAMON = "2099radviser@live.mcl.edu.ph";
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

/** The newest day up to today with nothing saved for Gian, so the test never touches his records. */
async function gianFreeDay() {
  const { data: days } = await db.from("dtr").select("date").eq("placement_id", DEMO.gian);
  const taken = new Set((days ?? []).map((d) => d.date as string));
  const d = new Date(`${manilaToday()}T00:00:00Z`);
  while (taken.has(d.toISOString().slice(0, 10))) d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

async function gianFreeWeek() {
  const monday = new Date(`${manilaToday()}T00:00:00Z`);
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  const week = monday.toISOString().slice(0, 10);
  const { count } = await db.from("daily_journal").select("*", { count: "exact", head: true }).eq("placement_id", DEMO.gian).eq("week_date", week);
  if (count) throw new Error(`Gian already has a journal for the week of ${week}.`);
  return week;
}

test("Supervisor 4 confirm acceptance: the student, the adviser and the coordinator are told, each with a link to the student", async ({ page }) => {
  test.setTimeout(240_000);
  page.on("dialog", (d) => d.accept());
  const { data: before } = await db.from("placement").select("acceptance_confirmed_at, updated_at").eq("placement_id", DEMO.gian).single();
  // Setup: Gian's acceptance was confirmed in the demo data; clear it so the button shows, and put it back after.
  await db.from("placement").update({ acceptance_confirmed_at: null }).eq("placement_id", DEMO.gian);
  const since = await startHandoff();
  try {
    await actAs(page, "hte");
    await page.goto("/hte");
    const row = page.locator("tr", { hasText: "Gian" });
    await shot(page, "4-1-supervisor-sees-confirm");
    const done = await submit(page, row.getByRole("button", { name: "Confirm acceptance" }));
    expect(done.error).toBeNull();
    await expect(row.getByText("Confirmed", { exact: true })).toBeVisible();

    const company = "NorthPeak Software Solutions";
    expect((await noticesFor(GIAN, since)).find((n) => n.title === `${company} confirmed your acceptance`)?.link).toBe("/student");
    const toRamon = (await noticesFor(RAMON, since)).find((n) => n.title.startsWith(`${company} confirmed the acceptance of`));
    expect(toRamon?.link).toBe(`/faculty/students/${DEMO.gian}`);
    const toMaria = (await noticesFor(MARIA, since)).find((n) => n.title.startsWith(`${company} confirmed the acceptance of`));
    expect(toMaria?.link).toBe(`/coordinator/students/${DEMO.gian}`);
    expect(await noticesFor(ADMIN, since), "the admin is not told (aike 2026-12-14)").toEqual([]);

    await actAs(page, GIAN);
    await page.goto("/student/updates");
    await expect(page.locator("main")).toContainText(`${company} confirmed your acceptance`);
    await shot(page, "4-2-student-told");
    await actAs(page, RAMON);
    await page.goto(toRamon!.link!);
    await expect(page.locator("main")).toContainText("Gian Student (demo)");
    await shot(page, "4-3-adviser-opens-link");
  } finally {
    await db.from("placement").update(before!).eq("placement_id", DEMO.gian);
    await deleteTestNotices(since);
    expect(await leftoverNotices(since)).toBe(0);
  }
});

test("Supervisor 6 approve a day: no notice; the student sees the day approved", async ({ page }) => {
  test.setTimeout(240_000);
  const day = await gianFreeDay();
  // Setup, not the handoff: the student → supervisor part is Student 9.
  const { data: row, error } = await db.from("dtr").insert({ placement_id: DEMO.gian, date: day, time_in: "08:00", time_out: "12:00", hours: 3, status: "pending" }).select("dtr_id").single();
  expect(error).toBeNull();
  const since = await startHandoff();
  try {
    await actAs(page, "hte");
    await page.goto(`/hte/trainees/${DEMO.gian}`);
    const form = page.locator(`#dtr-review-${row!.dtr_id}`);
    await expect(form).toBeVisible();
    const ok = await submit(page, form.getByRole("button", { name: "Approve" }));
    expect(ok.error).toBeNull();
    expect(ok.ok).toBe("Time record approved.");
    await shot(page, "6-1-supervisor-approved-day");
    expect(await leftoverNotices(since)).toBe(0);
    const { data: saved } = await db.from("dtr").select("status, verified").eq("dtr_id", row!.dtr_id).single();
    expect(saved).toEqual({ status: "approved", verified: true });

    await actAs(page, GIAN);
    await page.goto("/student/reports");
    await shot(page, "6-2-student-sees-approved");
  } finally {
    await db.from("dtr").delete().eq("dtr_id", row!.dtr_id);
    await deleteTestNotices(since);
    expect(await leftoverNotices(since)).toBe(0);
  }
});

test("Supervisor 8 attendance: marking a day absent tells the student, who sees it", async ({ page }) => {
  test.setTimeout(240_000);
  const day = await gianFreeDay();
  const since = await startHandoff();
  try {
    await actAs(page, "hte");
    await page.goto(`/hte/trainees/${DEMO.gian}`);
    const form = page.locator("form", { has: page.locator('select[name="attendance"] option[value="absent"]') }).filter({ has: page.locator('input[name="note"]') });
    await form.locator("[name=date]").fill(day);
    await form.locator("[name=attendance]").selectOption("absent");
    await form.locator("[name=note]").fill("[walk-test] Called in sick.");
    const ok = await submit(page, form.getByRole("button", { name: "Record" }));
    expect(ok.error).toBeNull();
    expect(ok.ok).toMatch(/ marked absent\.$/);
    await shot(page, "8-1-supervisor-marked-absent");

    const told = await noticesFor(GIAN, since);
    expect(told.some((n) => /^Your supervisor marked .+ as absent$/.test(n.title) && n.link === "/student/reports")).toBe(true);
    await actAs(page, GIAN);
    await page.goto("/student/reports");
    await expect(page.locator("main")).toContainText("Called in sick.");
    await shot(page, "8-2-student-sees-absence");
  } finally {
    await db.from("dtr").delete().eq("placement_id", DEMO.gian).eq("date", day).like("attendance_note", "[walk-test]%");
    await deleteTestNotices(since);
    expect(await leftoverNotices(since)).toBe(0);
  }
});

test("Supervisor 9 reject a journal: the student is told which week and sees the reason; the adviser is not told", async ({ page }) => {
  test.setTimeout(240_000);
  const week = await gianFreeWeek();
  const { data: j, error } = await db.from("daily_journal").insert({ placement_id: DEMO.gian, week_date: week, content: "[walk-test] Mon: set up the server." }).select("journal_id").single();
  expect(error).toBeNull();
  const since = await startHandoff();
  try {
    await actAs(page, "hte");
    await page.goto(`/hte/trainees/${DEMO.gian}`);
    const form = page.locator("form", { has: page.locator(`input[name="journal_id"][value="${j!.journal_id}"]`) });
    await form.getByLabel("Reason (needed to reject)").fill("[walk-test] Add Tuesday to Friday.");
    const no = await submit(page, form.getByRole("button", { name: "Reject" }));
    expect(no.error).toBeNull();
    await shot(page, "9-1-supervisor-rejected-week");

    expect((await noticesFor(GIAN, since)).some((n) => /^Your supervisor rejected your journal for the week of .+$/.test(n.title))).toBe(true);
    expect(await noticesFor(RAMON, since)).toEqual([]);
    await actAs(page, GIAN);
    await page.goto("/student/reports");
    await expect(page.locator("main")).toContainText("Add Tuesday to Friday.");
    await shot(page, "9-2-student-sees-reason");
  } finally {
    await db.from("daily_journal").delete().eq("journal_id", j!.journal_id);
    await deleteTestNotices(since);
    expect(await leftoverNotices(since)).toBe(0);
  }
});

test("Supervisor 10 performance evaluation: the adviser and the coordinator are told and see the average", async ({ page }) => {
  test.setTimeout(240_000);
  page.on("dialog", (d) => d.accept());
  const { count } = await db.from("performance_evaluation").select("*", { count: "exact", head: true }).eq("placement_id", DEMO.gian);
  expect(count, "Gian has no performance evaluation yet").toBe(0);
  const since = await startHandoff();
  try {
    await actAs(page, "hte");
    await page.goto(`/hte/trainees/${DEMO.gian}`);
    const names = await page.locator('input[type=radio][name^="c_"]').evaluateAll((els) => [...new Set(els.map((e) => (e as HTMLInputElement).name))]);
    expect(names.length).toBeGreaterThan(0);
    for (const n of names) await page.locator(`input[name="${n}"][value="4"]`).evaluate((e: HTMLElement) => e.click());
    await page.locator("textarea[name=comments]").fill("[walk-test] Reliable and quick to learn.");
    const sent = await submit(page, page.getByRole("button", { name: "Submit evaluation" }));
    expect(sent.error).toBeNull();
    await shot(page, "10-1-supervisor-sent-evaluation");

    const title = "Performance evaluation submitted for Gian Student (demo)";
    const toRamon = (await noticesFor(RAMON, since)).find((n) => n.title === title);
    expect(toRamon, "the adviser is told").toBeTruthy();
    expect(toRamon?.body, "no result in the notice (SEC-1)").toBeNull();
    expect(toRamon?.link).toBe(`/faculty/students/${DEMO.gian}`);
    expect((await noticesFor(MARIA, since)).find((n) => n.title === title)?.link).toBe(`/coordinator/students/${DEMO.gian}`);
    expect(await noticesFor(ADMIN, since), "the admin is not told (aike 2026-12-14)").toEqual([]);

    await actAs(page, RAMON);
    await page.goto(toRamon!.link!);
    await expect(page.locator("#evaluations")).toContainText("Reliable and quick to learn.");
    await page.locator("#evaluations").scrollIntoViewIfNeeded();
    await shot(page, "10-2-adviser-sees-evaluation");
    await actAs(page, "coordinator");
    await page.goto(`/coordinator/students/${DEMO.gian}`);
    await expect(page.locator("main")).toContainText("Reliable and quick to learn.");
  } finally {
    await db.from("performance_evaluation").delete().eq("placement_id", DEMO.gian);
    await deleteTestNotices(since);
    expect(await leftoverNotices(since)).toBe(0);
  }
});

test("Supervisor 11 announcement to one trainee: only that student is told and sees it", async ({ page }) => {
  test.setTimeout(240_000);
  page.on("dialog", (d) => d.accept());
  const TITLE = "[walk-test] No work on Friday";
  const since = await startHandoff();
  try {
    await actAs(page, "hte");
    await page.goto("/hte/announcements");
    await page.locator("select[name=to]").selectOption({ label: "Gian Student (demo)" });
    await page.locator("[name=title]").fill(TITLE);
    const sent = await submit(page, page.getByRole("button", { name: "Send" }));
    expect(sent.error).toBeNull();
    expect(sent.ok).toBe("Sent to Gian Student (demo).");
    await shot(page, "11-1-supervisor-sent");
    const { data: told } = await db.from("notification").select("users!inner(email)").eq("title", TITLE).gte("created_at", since);
    expect((told ?? []).map((t) => (t.users as unknown as { email: string }).email)).toEqual([GIAN]);

    await actAs(page, GIAN);
    await page.goto("/student/updates");
    await expect(page.locator("main")).toContainText(TITLE);
    await shot(page, "11-2-student-sees-it");
  } finally {
    await db.from("announcement").delete().eq("title", TITLE);
    await deleteTestNotices(since);
    expect(await leftoverNotices(since)).toBe(0);
  }
});
