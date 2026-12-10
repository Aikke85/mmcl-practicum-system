// Package 8 part 2, proofs from system-definition 4.7 (2026-12-07):
// DUR-8 the supervisor rejects a journal and the adviser returns one; DUR-7 the supervisor records
// an absence and a late day. Uses the demo student Gian (adviser Ramon, supervisor NorthPeak).
// The synthetic journals and days are in March 2025, far from the demo data; afterAll deletes them and
// the notifications this run sent Gian (audit_log rows stay: it refuses deletes).
import { expect, test, type Page } from "@playwright/test";
import { DEMO, db, expectSaved, signIn, submit } from "./helpers";

const RUN = `E2E-RP-${Date.now().toString(36)}`;
const START = new Date().toISOString();
const WEEK_REJECT = "2025-03-03";
const WEEK_RETURN = "2025-03-10";
const DAY_ABSENT_EMPTY = "2025-03-04"; // no time record: saved as a 0-hour day
const DAY_ABSENT_LOGGED = "2025-03-05"; // logged 8 h: the absence takes the hours off
const DAY_LATE = "2025-03-06"; // logged 8 h: late keeps them
const DAYS = [DAY_ABSENT_EMPTY, DAY_ABSENT_LOGGED, DAY_LATE];
const ids: Record<string, string> = {};

test.describe.configure({ mode: "serial" });

async function gianUserId() {
  const { data: p } = await db.from("placement").select("student_id").eq("placement_id", DEMO.gian).single();
  const { data: s } = await db.from("student").select("user_id").eq("student_id", p!.student_id).single();
  return s!.user_id as string;
}

async function removeSynthetic() {
  await db.from("daily_journal").delete().eq("placement_id", DEMO.gian).in("week_date", [WEEK_REJECT, WEEK_RETURN]);
  await db.from("dtr").delete().eq("placement_id", DEMO.gian).in("date", DAYS);
}

test.beforeAll(async () => {
  // Only rows this spec made can sit on these dates (an earlier run cut short); the demo data is in 2026.
  const { data: journals } = await db.from("daily_journal").select("content").eq("placement_id", DEMO.gian).in("week_date", [WEEK_REJECT, WEEK_RETURN]);
  expect((journals ?? []).every((j) => String(j.content).startsWith("E2E-RP-")), "a non-test journal sits on a test week").toBe(true);
  await removeSynthetic();
  for (const [key, week] of [["reject", WEEK_REJECT], ["return", WEEK_RETURN]] as const) {
    const { data, error } = await db
      .from("daily_journal")
      .insert({ placement_id: DEMO.gian, week_date: week, content: `${RUN} journal for ${key}` })
      .select("journal_id")
      .single();
    expect(error).toBeNull();
    ids[key] = data!.journal_id;
  }
  // The student logged two of the days (as the student's own save does).
  const logged = [DAY_ABSENT_LOGGED, DAY_LATE].map((date) => ({ placement_id: DEMO.gian, date, time_in: "08:00", time_out: "17:00", hours: 8, status: "pending", verified: false }));
  expect((await db.from("dtr").insert(logged)).error).toBeNull();
});

test.afterAll(async () => {
  await removeSynthetic();
  await db.from("notification").delete().eq("user_id", await gianUserId()).gte("created_at", START);
});

const journalRow = (p: Page, id: string) => p.locator(`#journal-${id}`);

test("DUR-8: the supervisor rejects a journal only with a reason, and the student sees it", async ({ page }) => {
  await signIn(page, "hte");
  await page.goto(`/hte/trainees/${DEMO.gian}`);
  const row = journalRow(page, ids.reject);
  await expect(row.getByText("Needs your review")).toBeVisible();

  // No reason: refused next to the field, nothing saved (C1)
  await row.getByRole("button", { name: "Reject" }).click();
  await expect(row.getByText(/reason/i).first()).toBeVisible();
  await page.waitForTimeout(1000);
  expect((await db.from("daily_journal").select("rep_status").eq("journal_id", ids.reject).single()).data!.rep_status).toBe("pending");

  await row.getByLabel("Reason (needed to reject)").fill(`${RUN} list the tasks per day`);
  await expectSaved(await submit(page, row.getByRole("button", { name: "Reject" })));
  const saved = (await db.from("daily_journal").select("rep_status, rep_reason, verified_by_rep").eq("journal_id", ids.reject).single()).data!;
  expect(saved).toEqual({ rep_status: "rejected", rep_reason: `${RUN} list the tasks per day`, verified_by_rep: false });

  await signIn(page, "student");
  await page.goto("/student/reports");
  await expect(page.getByText(`${RUN} list the tasks per day`)).toBeVisible();
});

test("DUR-8: the adviser returns a journal only with a remark, and the student sees it", async ({ page }) => {
  await signIn(page, "adviser");
  await page.goto(`/faculty/students/${DEMO.gian}`);
  const row = journalRow(page, ids.return);
  // The supervisor has not approved this week, so only Return is offered.
  await expect(row.getByRole("button", { name: "Acknowledge" })).toHaveCount(0);

  const refused = await submit(page, row.getByRole("button", { name: "Return" }));
  expect(refused.error).toBe("Add a remark explaining what to fix.");
  expect((await db.from("daily_journal").select("status").eq("journal_id", ids.return).single()).data!.status).toBe("submitted");

  await row.getByLabel("Remarks").fill(`${RUN} add what you learned this week`);
  const returned = await submit(page, row.getByRole("button", { name: "Return" }));
  await expectSaved(returned);
  expect(returned.ok).toBe("Journal returned to the student.");
  const saved = (await db.from("daily_journal").select("status, adviser_remarks").eq("journal_id", ids.return).single()).data!;
  expect(saved).toEqual({ status: "returned", adviser_remarks: `${RUN} add what you learned this week` });

  await signIn(page, "student");
  await page.goto("/student/reports");
  await expect(page.getByText(`${RUN} add what you learned this week`)).toBeVisible();
  await expect(page.getByText("Returned by adviser").first()).toBeVisible();
});

test("DUR-7: the supervisor records absences and a late day", async ({ page }) => {
  await signIn(page, "hte");
  const mark = async (date: string, attendance: "late" | "absent", note: string, dropPickerLimit = false) => {
    await page.goto(`/hte/trainees/${DEMO.gian}`);
    const form = page.locator("#attendance form");
    // Supervisor walk H4 (2026-12-10): the picker stops at today; drop that limit to reach the server's own check.
    if (dropPickerLimit) await form.locator("[name=date]").evaluate((el) => el.removeAttribute("max"));
    await form.locator("[name=date]").fill(date);
    await form.locator("[name=attendance]").selectOption(attendance);
    await form.locator("[name=note]").fill(note);
    return submit(page, form.getByRole("button", { name: "Record" }));
  };
  const day = async (date: string) => {
    const r = (await db.from("dtr").select("hours, attendance, attendance_note, status").eq("placement_id", DEMO.gian).eq("date", date).single()).data!;
    return { ...r, hours: Number(r.hours) };
  };

  await expectSaved(await mark(DAY_ABSENT_EMPTY, "absent", `${RUN} sick`));
  expect(await day(DAY_ABSENT_EMPTY)).toEqual({ hours: 0, attendance: "absent", attendance_note: `${RUN} sick`, status: "approved" });

  await expectSaved(await mark(DAY_ABSENT_LOGGED, "absent", `${RUN} left before noon`));
  expect(await day(DAY_ABSENT_LOGGED)).toEqual({ hours: 0, attendance: "absent", attendance_note: `${RUN} left before noon`, status: "approved" });

  await expectSaved(await mark(DAY_LATE, "late", `${RUN} came in 9:30`));
  expect(await day(DAY_LATE)).toEqual({ hours: 8, attendance: "late", attendance_note: `${RUN} came in 9:30`, status: "pending" });

  // A future day is refused: the picker stops at today, and the server refuses it too
  await page.goto(`/hte/trainees/${DEMO.gian}`);
  const max = await page.locator("#attendance form [name=date]").getAttribute("max");
  expect(max).toBe(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date()));
  const future = await mark("2099-01-05", "absent", `${RUN} future`, true);
  expect(future.error).toBe("You can't mark a day that hasn't happened yet.");
  expect((await db.from("dtr").select("dtr_id").eq("placement_id", DEMO.gian).eq("date", "2099-01-05")).data).toEqual([]);
});
