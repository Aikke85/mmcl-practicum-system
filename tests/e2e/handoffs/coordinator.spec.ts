// Handoffs a practicum coordinator starts, proven by signing in as each receiver (docs/walkthrough/coordinator.md, METHOD.md step 4).
// Overnight walks 2026-12-14 (aike: "do every user and every function"). Each test deletes what it made,
// puts back every row it changed, and fails if a notice is left.
// Not run on purpose: issuing a letter (takes an endorsement number; proven in Student 7), grades (final).
// The placement form runs once on Andrea and is restored in full (CQ1, "Coordinator 6"), never setting Deployed. Run against a local build: npx playwright test tests/e2e/handoffs/coordinator.spec.ts
import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import { db, submit, DEMO } from "../helpers";
import { actAs, deleteTestNotices, leftoverNotices, startHandoff } from "./handoff";

test.use({ actionTimeout: 15_000, navigationTimeout: 30_000 });

const SHOTS = "tour-shots/handoffs/coordinator";
const GIAN = "2099gstudent@live.mcl.edu.ph";
const ANDREA = "2099demo.andrea@live.mcl.edu.ph";
const ANA = "northpeak@example.com"; // Gian's company supervisor (NorthPeak)
const ANDREA_PLACEMENT = "95a9f047-d724-4168-9673-72ce92915c82"; // BSIT, pending, no adviser, no company
const RAMON_ADVISER = "6de6fbf2-6cd6-409d-8cb7-e60c8ddb5bd4"; // BSIT adviser
const BAYSIDE = "aa418ae4-cd2d-4eb2-b53f-761ff73dfcb7";
const LIABILITY_WAIVER = "e5c5fb38-ac33-411b-9c9c-0c2413f1a855"; // OVPAA-030C, has a blank form

async function shot(page: Page, name: string) {
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: `${SHOTS}/${name}.png` });
}

async function noticesFor(email: string, since: string) {
  const { data: u } = await db.from("users").select("user_id").eq("email", email).single();
  const { data } = await db.from("notification").select("title, body, link").eq("user_id", u!.user_id).gte("created_at", since);
  return data ?? [];
}

async function recipientsSince(since: string) {
  const { data } = await db.from("notification").select("user_id").gte("created_at", since);
  return Array.from(new Set((data ?? []).map((n) => n.user_id as string)));
}

test("Coordinator 11 decline an endorsement: the student is told and sees the reason", async ({ page }) => {
  test.setTimeout(240_000);
  // Setup, not the handoff: a waiting request from Andrea (the student → coordinator part is Student 7).
  const { data: pref, error } = await db
    .from("student_hte_preference")
    .insert({ placement_id: ANDREA_PLACEMENT, hte_id: BAYSIDE, rank: 1, source: "student", status: "requested", recipient_name: "[walk-test] HR Officer", company_address: "Calamba" })
    .select("preference_id")
    .single();
  expect(error).toBeNull();
  const since = await startHandoff();
  page.on("dialog", (d) => d.accept());
  try {
    await actAs(page, "coordinator");
    await page.goto("/coordinator/endorsements");
    const form = page.locator("form", { has: page.locator(`input[name="endorsement_id"][value="${pref!.preference_id}"]`) });
    await form.getByLabel("Remarks").fill("[walk-test] Choose a company with an active MOA.");
    await shot(page, "11-1-coordinator-declines");
    const back = await submit(page, form.getByRole("button", { name: "Decline" }));
    expect(back.error).toBeNull();
    expect(back.ok).toBe("Request declined.");

    const told = await noticesFor(ANDREA, since);
    expect(told).toHaveLength(1);
    expect(told[0].title).toBe("Your endorsement request to Bayside Cloud Works was not approved");
    expect(told[0].body).toBe("[walk-test] Choose a company with an active MOA.");
    expect(told[0].link).toBe("/student/endorsements");
    await actAs(page, ANDREA);
    await page.goto("/student/endorsements");
    await expect(page.locator("main")).toContainText("Coordinator: [walk-test] Choose a company with an active MOA.");
    await expect(page.locator("main")).toContainText("Not approved");
    await shot(page, "11-2-student-sees-reason");
  } finally {
    await db.from("student_hte_preference").delete().eq("preference_id", pref!.preference_id);
    await deleteTestNotices(since);
    expect(await leftoverNotices(since)).toBe(0);
  }
});

test("Coordinator 5 allow a new endorsement request: the placed student is told; closing it sends nothing", async ({ page }) => {
  test.setTimeout(240_000);
  const { data: before } = await db.from("placement").select("new_endorsement_allowed, updated_at").eq("placement_id", DEMO.gian).single();
  expect(before!.new_endorsement_allowed).toBe(false);
  const since = await startHandoff();
  page.on("dialog", (d) => d.accept());
  try {
    await actAs(page, "coordinator");
    await page.goto(`/coordinator/students/${DEMO.gian}#endorsements`);
    const back = await submit(page, page.getByRole("button", { name: "Allow a new request" }));
    expect(back.error).toBeNull();
    await expect(page.locator("main")).toContainText("The student may request a new endorsement.");
    await shot(page, "5-1-coordinator-allows");

    const told = await noticesFor(GIAN, since);
    expect(told).toEqual([{ title: "You may request a new endorsement", body: "Your coordinator opened a new endorsement request for you.", link: "/student/endorsements" }]);
    await actAs(page, GIAN);
    await page.goto("/student/endorsements");
    await shot(page, "5-2-student-form-open");

    await actAs(page, "coordinator");
    await page.goto(`/coordinator/students/${DEMO.gian}#endorsements`);
    const closed = await submit(page, page.getByRole("button", { name: "Close new requests" }));
    expect(closed.error).toBeNull();
    expect(await noticesFor(GIAN, since)).toHaveLength(1); // closing tells no one
  } finally {
    await db.from("placement").update(before!).eq("placement_id", DEMO.gian);
    await deleteTestNotices(since);
    expect(await leftoverNotices(since)).toBe(0);
  }
});

test("Coordinator 14 assign an adviser: the adviser and the student are told; the adviser sees the student", async ({ page }) => {
  test.setTimeout(240_000);
  const { data: before } = await db.from("placement").select("adviser_id, updated_at").eq("placement_id", ANDREA_PLACEMENT).single();
  expect(before!.adviser_id).toBeNull();
  const since = await startHandoff();
  try {
    await actAs(page, "coordinator");
    await page.goto("/coordinator/faculty");
    const form = page.locator("form", { has: page.getByRole("button", { name: "Assign selected" }) });
    await form.locator("select[name=adviser_id]").selectOption(RAMON_ADVISER);
    await form.locator(`input[name=placement_id][value="${ANDREA_PLACEMENT}"]`).check();
    await shot(page, "14-1-coordinator-assigns");
    const back = await submit(page, form.getByRole("button", { name: "Assign selected" }));
    expect(back.error).toBeNull();
    expect(back.ok).toBe("Assigned 1 student.");

    expect(await noticesFor(ANDREA, since)).toEqual([{ title: "Your practicum adviser was assigned", body: null, link: "/student" }]);
    expect(await noticesFor("2099radviser@live.mcl.edu.ph", since)).toEqual([{ title: "1 practicum student was assigned to you", body: null, link: "/faculty" }]);
    await actAs(page, "adviser");
    await page.goto("/faculty");
    await expect(page.locator("main")).toContainText("Andrea Cruz (demo)");
    await shot(page, "14-2-adviser-sees-student");
    await actAs(page, ANDREA);
    await page.goto("/student");
    await expect(page.locator("main")).toContainText("Ramon");
    await shot(page, "14-3-student-sees-adviser");
  } finally {
    await db.from("placement").update(before!).eq("placement_id", ANDREA_PLACEMENT);
    await deleteTestNotices(since);
    expect(await leftoverNotices(since)).toBe(0);
  }
});

test("Coordinator 16 announcement to the supervisors of my interns: only supervisors receive it", async ({ page }) => {
  test.setTimeout(240_000);
  const TITLE = "[walk-test] Midterm visit week";
  const since = await startHandoff();
  page.on("dialog", (d) => d.accept());
  try {
    await actAs(page, "coordinator");
    await page.goto("/coordinator/notifications");
    const form = page.locator("form", { has: page.locator("input[name=title]") });
    await form.locator("select[name=target]").selectOption("hte");
    await expect(form.locator("select[name=target] option:checked")).toHaveText("Company supervisors of my interns");
    await form.locator("input[name=title]").fill(TITLE);
    await form.locator("textarea[name=body]").fill("[walk-test] Advisers visit next week.");
    const back = await submit(page, form.getByRole("button", { name: "Send" }));
    expect(back.error).toBeNull();
    const n = Number(/^Sent to (\d+) /.exec(back.ok ?? "")?.[1]);
    expect(n).toBeGreaterThan(0);

    const ids = await recipientsSince(since);
    expect(ids).toHaveLength(n);
    const { data: reps } = await db.from("hte_representative").select("user_id").in("user_id", ids);
    expect(reps ?? []).toHaveLength(n); // every recipient is a company supervisor
    expect((await noticesFor(ANA, since)).some((x) => x.title === TITLE)).toBe(true);

    await actAs(page, ANA);
    await page.goto("/hte");
    // Staff read notices in the Notifications card on their home page (components/practicum/Notifications.tsx).
    await expect(page.locator("main")).toContainText(TITLE);
    await shot(page, "16-2-supervisor-home-notices");
  } finally {
    await db.from("announcement").delete().eq("title", TITLE);
    await deleteTestNotices(since);
    expect(await leftoverNotices(since)).toBe(0);
  }
});

test("Coordinator 22 send a blank form to my program's advisers: each is told and can download it", async ({ page }) => {
  test.setTimeout(240_000);
  const since = await startHandoff();
  page.on("dialog", (d) => d.accept());
  try {
    await actAs(page, "coordinator");
    await page.goto("/coordinator/checklist");
    const form = page.locator("form", { has: page.locator(`input[name=stage_id][value="${LIABILITY_WAIVER}"]`) });
    await page.locator("details", { has: form }).locator("summary").click();
    await form.getByLabel("Send to").selectOption("advisers");
    await form.getByLabel("Note (optional)").fill("[walk-test] Keep a copy for the visit.");
    await shot(page, "22-1-coordinator-sends-form");
    const back = await submit(page, form.getByRole("button", { name: "Send form" }));
    expect(back.error).toBeNull();

    const ids = await recipientsSince(since);
    expect(ids.length).toBeGreaterThan(0);
    const { data: advisers } = await db.from("faculty_adviser").select("user_id, program_id").in("user_id", ids);
    expect(advisers ?? []).toHaveLength(ids.length); // advisers only
    expect(new Set((advisers ?? []).map((a) => a.program_id))).toEqual(new Set(["abc60cb6-d696-4736-82ca-8a44122fd7d8"])); // Maria's program only

    const told = await noticesFor("2099radviser@live.mcl.edu.ph", since);
    expect(told).toHaveLength(1);
    expect(told[0].title).toBe("Form: OVPAA-030C · Liability Waiver");
    expect(told[0].link).toBe(`/api/templates/${LIABILITY_WAIVER}`);
    await actAs(page, "adviser");
    const file = await page.request.get(told[0].link!);
    expect(file.status()).toBe(200);
  } finally {
    await db.from("announcement").delete().like("title", "Form: %").gte("created_at", since);
    await deleteTestNotices(since);
    expect(await leftoverNotices(since)).toBe(0);
  }
});

test("Coordinator 4 reopen the skill assessment: the student is told the reason and may take it once more", async ({ page }) => {
  test.setTimeout(240_000);
  const { data: student } = await db.from("placement").select("student_id").eq("placement_id", DEMO.gian).single();
  const { count: open } = await db.from("assessment_retake").select("*", { count: "exact", head: true }).eq("student_id", student!.student_id).is("used_at", null);
  expect(open).toBe(0);
  const since = await startHandoff();
  try {
    await actAs(page, "coordinator");
    await page.goto(`/coordinator/students/${DEMO.gian}`);
    const form = page.locator("form", { has: page.getByRole("button", { name: "Reopen the assessment" }) });
    await form.locator("input[name=reason]").fill("[walk-test] The internet dropped.");
    const back = await submit(page, form.getByRole("button", { name: "Reopen the assessment" }));
    expect(back.error).toBeNull();
    expect(back.ok).toBe("Reopened the skill assessment for Gian Student (demo).");

    expect(await noticesFor(GIAN, since)).toEqual([
      { title: "Your skill assessment is reopened", body: "You may take it once more. Reason: [walk-test] The internet dropped.", link: "/student/assessment" },
    ]);
    await actAs(page, GIAN);
    await page.goto("/student/assessment");
    await expect(page.locator("main")).toContainText("Take the assessment again");
    await shot(page, "4-2-student-may-retake");
  } finally {
    await db.from("assessment_retake").delete().eq("student_id", student!.student_id).like("reason", "[walk-test]%");
    await deleteTestNotices(since);
    expect(await leftoverNotices(since)).toBe(0);
  }
});

// CQ1 (aike's delegation, 2026-12-14: yes). The placement form on a demo student, restored in full afterwards.
// Andrea is Pre-practicum with no company: the test sets Endorsed (not Deployed, not "accepted"), Bayside and its
// supervisor in one save, proves both notices by signing in as each receiver, then puts every field back by SQL.
test("Coordinator 6 placement form: a status change tells the student, a supervisor change tells the supervisor", async ({ page }) => {
  test.setTimeout(240_000);
  const LORNA = "demo.lorna@example.com"; // Bayside's company supervisor
  const LORNA_REP = "39427c13-742d-4bf7-94af-8321f38c3d95";
  const FIELDS = "status, hte_id, rep_id, adviser_id, coordinator_id, position, ojt_type, start_date, end_date, required_hours, section_id"; // not updated_at: the set_updated_at trigger stamps it on every update
  const { data: before } = await db.from("placement").select(FIELDS).eq("placement_id", ANDREA_PLACEMENT).single();
  expect(before!.status).toBe("pending");
  expect(before!.hte_id).toBeNull();
  const since = await startHandoff();
  try {
    await actAs(page, "coordinator");
    await page.goto(`/coordinator/students/${ANDREA_PLACEMENT}`);
    const form = page.locator("form", { has: page.locator('select[name="status"]') });
    await form.locator('select[name="status"]').selectOption("endorsed");
    await form.locator('select[name="company_id"]').selectOption(BAYSIDE);
    await form.locator('select[name="supervisor_id"]').selectOption(LORNA_REP);
    await shot(page, "6-1-coordinator-saves-placement");
    const back = await submit(page, form.getByRole("button", { name: "Save placement" }));
    expect(back.error).toBeNull();
    expect(back.ok).toMatch(/^Placement saved\./);

    expect(await noticesFor(ANDREA, since)).toEqual([{ title: "Your practicum status is now: Endorsed", body: null, link: "/student" }]);
    expect(await noticesFor(LORNA, since)).toEqual([{ title: "A trainee was assigned to you", body: null, link: `/hte/trainees/${ANDREA_PLACEMENT}` }]);
    expect(await recipientsSince(since)).toHaveLength(2); // nobody else

    await actAs(page, LORNA);
    await page.goto(`/hte/trainees/${ANDREA_PLACEMENT}`);
    await expect(page.locator("main")).toContainText("Andrea Cruz (demo)");
    await shot(page, "6-2-supervisor-sees-trainee");
    await actAs(page, ANDREA);
    await page.goto("/student/updates");
    await expect(page.locator("main")).toContainText("Your practicum status is now: Endorsed");
    await shot(page, "6-3-student-told");
  } finally {
    await db.from("placement").update(before!).eq("placement_id", ANDREA_PLACEMENT);
    await deleteTestNotices(since); // before any check, so a failed check leaves no notice behind
    const { data: after } = await db.from("placement").select(FIELDS).eq("placement_id", ANDREA_PLACEMENT).single();
    expect(after).toEqual(before); // every field back
    expect(await leftoverNotices(since)).toBe(0);
  }
});
