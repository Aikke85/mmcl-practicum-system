// The whole practicum for one synthetic student, through the real UI, across all six roles.
// Every step checks the database. Creates UAT-TEST records only and deletes them at the end.
// Issuing a letter uses one endorsement reference number (END-YYYY-NNNN); afterAll puts the counter back.
import path from "node:path";
import { expect, test, type Browser, type Locator, type Page } from "@playwright/test";
import { db, expectSaved, formWith, makePdf, pick, PASSWORD, signIn, submit, type Role } from "./helpers";
import { cleanupUat, UAT } from "./uat-data";

test.describe.configure({ mode: "serial" });

const FILES = path.resolve(__dirname, "..", "..", "test-results", "uat-files");
const ids: Record<string, string> = {};
const pages = new Map<string, Page>();
let browser: Browser;

/** One signed-in page per person, reused across steps. */
async function as(who: Role | string) {
  if (!pages.has(who)) {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
    const p = await ctx.newPage();
    p.on("dialog", (d) => d.accept());
    await signIn(p, who);
    pages.set(who, p);
  }
  return pages.get(who)!;
}
async function go(p: Page, url: string) {
  await p.goto(url);
  await p.waitForLoadState("networkidle");
}
async function fill(form: Locator, values: Record<string, string>) {
  for (const [name, v] of Object.entries(values)) {
    const el = form.locator(`[name="${name}"]`).first();
    const tag = await el.evaluate((e) => e.tagName.toLowerCase());
    if (tag === "select") await el.selectOption(v);
    else await el.fill(v);
  }
}
const rowForm = (p: Page, field: string, value: string) => p.locator("form").filter({ has: p.locator(`input[name=${field}][value="${value}"]`) });

// The letter this test issues raises endorsement_counter for the year; cleanupUat deletes the letter
// but not the counter. Remember it here and put it back afterwards (lessons-learned 2026-12-09).
const letterYear = Number(new Intl.DateTimeFormat("en", { timeZone: "Asia/Manila", year: "numeric" }).format(new Date()));
let counterBefore: number | null = null;

async function restoreCounter() {
  const { data: refs } = await db.from("student_hte_preference").select("reference_no").like("reference_no", `END-${letterYear}-%`);
  const highest = Math.max(0, ...(refs ?? []).map((r) => Number(String(r.reference_no).split("-")[2]) || 0));
  if (counterBefore === null) {
    if (highest === 0) await db.from("endorsement_counter").delete().eq("year", letterYear);
    return;
  }
  // Only lower it when no letter still uses a number above the old value (someone else issued one meanwhile).
  if (highest <= counterBefore) await db.from("endorsement_counter").update({ last_no: counterBefore }).eq("year", letterYear);
  else console.log(`LIVE-DATA endorsement_counter ${letterYear} left as is: a letter END-${letterYear}-${highest} exists above ${counterBefore}`);
  const { data: now } = await db.from("endorsement_counter").select("last_no").eq("year", letterYear).maybeSingle();
  console.log(`LIVE-DATA endorsement_counter ${letterYear} before=${counterBefore} after=${now?.last_no ?? null}`);
}

test.beforeAll(async ({ browser: b }) => {
  expect(PASSWORD, "set E2E_PASSWORD").not.toBe("");
  browser = b;
  await cleanupUat(); // in case an earlier run was cut short
  const { data } = await db.from("endorsement_counter").select("last_no").eq("year", letterYear).maybeSingle();
  counterBefore = (data?.last_no as number | undefined) ?? null;
});

test.afterAll(async () => {
  for (const p of pages.values()) await p.context().close();
  await cleanupUat();
  await restoreCounter();
});

test("OSPGE adds a partner company, then its active MOA on the MOA page", async () => {
  const p = await as("ospge");
  await go(p, "/coordinator/companies");
  const form = formWith(p, "contact_email", "Add company");
  expect(await form.locator("[name=moa_status]").count(), "company form has no MOA fields").toBe(0);
  await fill(form, { name: UAT.company, industry: "Software (synthetic)", city: "Calamba, Laguna", contact_email: "uat.contact@example.com", req_software: "2", req_data: "2" });
  await expectSaved(await submit(p, form.getByRole("button", { name: "Add company" })));
  ids.company = (await db.from("hte_company").select("hte_id").eq("name", UAT.company).single()).data!.hte_id;

  await go(p, "/coordinator/moa");
  const moaForm = p.locator("form:visible").filter({ has: p.locator("[name=hte_id]") }).last();
  await fill(moaForm, { hte_id: ids.company, status: "active", date_signed: "2026-01-10", expiry_date: "2028-01-10" });
  await expectSaved(await submit(p, moaForm.locator("button[type=submit]")));
  expect((await db.from("moa").select("status").eq("hte_id", ids.company)).data).toEqual([{ status: "active" }]);
});

test("coordinator creates the student and the company supervisor", async () => {
  const p = await as("coordinator");
  for (const [role, values] of [
    ["student", { full_name: UAT.studentName, email: UAT.studentEmail, password: PASSWORD, student_no: "UAT-0001" }],
    ["hte", { full_name: UAT.supervisorName, email: UAT.supervisorEmail, password: PASSWORD, company_id: "", position: "UAT Manager" }],
  ] as const) {
    await go(p, "/coordinator/accounts");
    const form = formWith(p, "full_name");
    await form.locator("[name=role]").selectOption(role);
    await fill(form, { ...values, ...(role === "hte" ? { company_id: ids.company } : {}) });
    await expectSaved(await submit(p, form.locator("button[type=submit]")));
  }
  const user = (await db.from("users").select("user_id").eq("email", UAT.studentEmail).single()).data!;
  ids.studentUser = user.user_id;
  const student = (await db.from("student").select("student_id").eq("user_id", user.user_id).single()).data!;
  ids.placement = (await db.from("placement").select("placement_id").eq("student_id", student.student_id).single()).data!.placement_id;
  const supUser = (await db.from("users").select("user_id").eq("email", UAT.supervisorEmail).single()).data!;
  ids.rep = (await db.from("hte_representative").select("rep_id").eq("user_id", supUser.user_id).single()).data!.rep_id;
});

test("student takes the assessment and sees the company recommended", async () => {
  const p = await as(UAT.studentEmail);
  await go(p, "/student/assessment");
  const names = await p.$$eval("input[type=radio][name^=item_]", (r) => [...new Set(r.map((x) => (x as HTMLInputElement).name))]);
  expect(names.length).toBeGreaterThan(0);
  const form = formWith(p, names[0]);
  for (const n of names) await pick(form.locator(`[name="${n}"][value="3"]`));
  await expectSaved(await submit(p, form.locator("button[type=submit]")));
  await go(p, "/student/companies");
  await expect(p.locator("main")).toContainText(UAT.company);
});

test("student requests an endorsement; coordinator issues the letter; student reports accepted", async () => {
  const s = await as(UAT.studentEmail);
  await go(s, "/student/endorsements");
  const form = formWith(s, "recipient_name");
  await form.locator("select").first().selectOption(ids.company);
  await fill(form, { recipient_name: "UAT Recipient", recipient_position: "HR Lead" });
  await expectSaved(await submit(s, form.locator("button[type=submit]")));
  ids.endorsement = (await db.from("student_hte_preference").select("preference_id").eq("placement_id", ids.placement).single()).data!.preference_id;

  const c = await as("coordinator");
  await go(c, "/coordinator/endorsements");
  await expectSaved(await submit(c, rowForm(c, "endorsement_id", ids.endorsement).locator("button[name=decision][value=issue]")));
  const e = (await db.from("student_hte_preference").select("status,reference_no").eq("preference_id", ids.endorsement).single()).data!;
  expect(e.status).toBe("issued");

  await go(s, `/endorsement/${ids.endorsement}`);
  await expect(s.locator("body")).toContainText(e.reference_no!);
  await go(s, "/student/endorsements");
  await expectSaved(await submit(s, rowForm(s, "endorsement_id", ids.endorsement).locator("button[name=outcome][value=accepted]")));
  expect((await db.from("placement").select("hte_id").eq("placement_id", ids.placement).single()).data!.hte_id).toBe(ids.company);
});

// Waterfall (aike 2026-12-12): Deployed waits until every pre-practicum step is done. Required hours are
// 8 so the one approved 8-hour day below finishes Monitoring and the evaluation documents can open.
test("coordinator can't deploy before pre-practicum is done; saves the placement; supervisor confirms the acceptance", async () => {
  const c = await as("coordinator");
  await go(c, `/coordinator/students/${ids.placement}`);
  const { data: ramon } = await db.from("faculty_adviser").select("adviser_id").eq("user_id", "520db524-b038-4fd8-8097-0b67e919ae8c").single();
  const before = (await db.from("placement").select("status").eq("placement_id", ids.placement).single()).data!.status as string;
  const values = { company_id: ids.company, adviser_id: ramon!.adviser_id, supervisor_id: ids.rep, start_date: "2026-09-01", end_date: "2026-12-18", required_hours: "8" };
  let form = formWith(c, "required_hours");
  await fill(form, { ...values, status: "deployed" });
  const refused = await submit(c, form.getByRole("button", { name: "Save placement" }));
  expect(refused.error).toContain("Finish Pre-practicum first");
  expect((await db.from("placement").select("status").eq("placement_id", ids.placement).single()).data!.status).toBe(before);

  await go(c, `/coordinator/students/${ids.placement}`);
  form = formWith(c, "required_hours");
  await fill(form, { ...values, status: before });
  await expectSaved(await submit(c, form.getByRole("button", { name: "Save placement" })));

  const h = await as(UAT.supervisorEmail);
  await go(h, "/hte");
  await expectSaved(await submit(h, rowForm(h, "placement_id", ids.placement).locator("button")));
  expect((await db.from("placement").select("acceptance_confirmed_at").eq("placement_id", ids.placement).single()).data!.acceptance_confirmed_at).toBeTruthy();
});

/** The BSIT document steps in phase order (the UAT student is BSIT). */
async function docStages() {
  const { data: prog } = await db.from("program").select("program_id").eq("code", "BSIT").single();
  const order = ["pre", "deployment", "monitoring", "evaluation"];
  return (await db.from("pre_deployment_stage").select("stage_id,stage_name,phase,program_id").eq("active", true).eq("requires_file", true)).data!
    .filter((x) => !x.program_id || x.program_id === prog!.program_id)
    .sort((a, b) => order.indexOf(a.phase) - order.indexOf(b.phase));
}
async function upload(stageId: string, v: number) {
  const s = await as(UAT.studentEmail);
  await go(s, "/student/requirements");
  // Task list: each document is a row that opens; a "Cannot start yet" row has no form at all.
  const row = s.locator(`#doc-${stageId}`);
  if (!(await row.count())) return null;
  if ((await row.locator("details").first().getAttribute("open")) === null) await row.locator("summary").first().click();
  const form = rowForm(s, "requirement_id", stageId);
  if (!(await form.count())) return null;
  await form.locator("input[type=file]").setInputFiles(makePdf(FILES, `${stageId.slice(0, 8)}-v${v}.pdf`, `UAT-TEST v${v}`));
  return submit(s, form.locator("button[type=submit]"));
}
async function review(stageId: string, decision: "approved" | "rejected", remarks?: string) {
  const c = await as("coordinator");
  const sub = (await db.from("student_stage_submission").select("submission_id").eq("placement_id", ids.placement).eq("stage_id", stageId).eq("status", "pending").single()).data!;
  await go(c, "/coordinator/requirements");
  const form = rowForm(c, "submission_id", sub.submission_id);
  if (remarks) await form.locator("[name=remarks]").fill(remarks);
  return submit(c, form.locator(`button[name=decision][value=${decision}]`));
}
/** The coordinator ticks the office steps of one phase (the steps that are neither a document nor automatic). */
async function tickPhase(phase: string) {
  const c = await as("coordinator");
  const { data: prog } = await db.from("program").select("program_id").eq("code", "BSIT").single();
  const ticks = (await db.from("pre_deployment_stage").select("stage_name,program_id").eq("active", true).eq("phase", phase).eq("requires_file", false).is("auto_key", null)).data!
    .filter((x) => !x.program_id || x.program_id === prog!.program_id);
  for (const t of ticks) {
    await go(c, `/coordinator/students/${ids.placement}`);
    const button = c.locator(`button[aria-label="Mark as done: ${t.stage_name}"]`);
    if (await button.count()) await expectSaved(await submit(c, button));
  }
}

test("pre-practicum: documents (a return with a remark, v2), office ticks, then the coordinator deploys", async () => {
  test.setTimeout(180_000);
  const s = await as(UAT.studentEmail);
  const stages = await docStages();
  expect(await upload(stages.find((x) => x.phase === "deployment")!.stage_id, 1), "deployment upload hidden before pre-practicum is done").toBeNull();

  const pre = stages.filter((x) => x.phase === "pre");
  for (const st of pre) await expectSaved((await upload(st.stage_id, 1))!);
  await expectSaved(await review(pre[1].stage_id, "rejected", "UAT-TEST: photo is missing"));
  await expectSaved(await review(pre[0].stage_id, "approved"));
  await go(s, "/student/requirements");
  await expect(s.locator("main")).toContainText("photo is missing");
  await expectSaved((await upload(pre[1].stage_id, 2))!);
  await expectSaved(await review(pre[1].stage_id, "approved"));
  await tickPhase("pre");

  const c = await as("coordinator");
  await go(c, `/coordinator/students/${ids.placement}`);
  const form = formWith(c, "required_hours");
  await fill(form, { status: "deployed" });
  await expectSaved(await submit(c, form.getByRole("button", { name: "Save placement" })));
  expect((await db.from("placement").select("status").eq("placement_id", ids.placement).single()).data!.status).toBe("deployed");
});

test("student logs two days and a journal; a future day is not saved", async () => {
  const p = await as(UAT.studentEmail);
  for (const d of ["2026-09-01", "2026-09-02"]) {
    await go(p, "/student/reports");
    const form = formWith(p, "time_in");
    await fill(form, { date: d, time_in: "08:00", time_out: "17:00" });
    await expectSaved(await submit(p, form.locator("button[type=submit]")));
  }
  const days = (await db.from("dtr").select("date,hours").eq("placement_id", ids.placement).order("date")).data!;
  expect(days.map((d) => Number(d.hours))).toEqual([8, 8]); // 1-hour lunch taken off (C7)

  await go(p, "/student/reports");
  const future = formWith(p, "time_in");
  await fill(future, { date: "2099-01-01", time_in: "08:00", time_out: "17:00" });
  await future.locator("button[type=submit]").click();
  await p.waitForTimeout(1500);
  expect((await db.from("dtr").select("dtr_id").eq("placement_id", ids.placement).eq("date", "2099-01-01")).data).toEqual([]);

  await go(p, "/student/reports");
  const journal = formWith(p, "content");
  await fill(journal, { week_date: "2026-08-31", content: "UAT-TEST journal: set up the project, wrote two features, paired with the lead." });
  await expectSaved(await submit(p, journal.locator("button[type=submit]")));
  ids.journal = (await db.from("daily_journal").select("journal_id").eq("placement_id", ids.placement).single()).data!.journal_id;
});

test("supervisor approves a day, must give a reason to reject (C1), approves the journal", async () => {
  const p = await as(UAT.supervisorEmail);
  const days = (await db.from("dtr").select("dtr_id").eq("placement_id", ids.placement).order("date")).data!;
  await go(p, `/hte/trainees/${ids.placement}`);
  await expectSaved(await submit(p, rowForm(p, "dtr_id", days[0].dtr_id).locator("button[name=decision][value=approved]")));

  await go(p, `/hte/trainees/${ids.placement}`);
  const second = rowForm(p, "dtr_id", days[1].dtr_id).filter({ has: p.locator("button[name=decision]") });
  await second.locator("button[name=decision][value=rejected]").click(); // no reason: the browser stops it
  await p.waitForTimeout(1000);
  expect((await db.from("dtr").select("status").eq("dtr_id", days[1].dtr_id).single()).data!.status).toBe("pending");
  await second.locator("[name=reason]").fill("UAT-TEST: time out does not match the logbook");
  await expectSaved(await submit(p, second.locator("button[name=decision][value=rejected]")));

  await go(p, `/hte/trainees/${ids.placement}`);
  await expectSaved(await submit(p, rowForm(p, "journal_id", ids.journal).locator("button[name=decision][value=approved]")));
  expect((await db.from("daily_journal").select("rep_status").eq("journal_id", ids.journal).single()).data!.rep_status).toBe("approved");
});

test("adviser acknowledges the journal, logs a visit with proof, gives P", async () => {
  const p = await as("adviser");
  await go(p, `/faculty/students/${ids.placement}`);
  await expect(p.locator("#lead-name")).toHaveText(UAT.studentName);
  await expectSaved(await submit(p, rowForm(p, "journal_id", ids.journal).locator("button[name=decision][value=acknowledged]")));

  await go(p, `/faculty/students/${ids.placement}`);
  const visit = formWith(p, "observations");
  await fill(visit, { visit_date: "2026-09-10", mode: "on-site", observations: "UAT-TEST: doing well, attends stand-ups.", endorse_next_batch: "yes" });
  await visit.locator("[name=proof]").setInputFiles(makePdf(FILES, "visit.pdf", "UAT-TEST visit proof"));
  await expectSaved(await submit(p, visit.locator("button[type=submit]")));
  const report = (await db.from("progress_report").select("report_id").eq("placement_id", ids.placement).single()).data!;
  const proof = await p.request.get(`/api/files/${report.report_id}?kind=visit`);
  expect(proof.headers()["content-type"]).toBe("application/pdf");

  await go(p, `/faculty/students/${ids.placement}`);
  const evalForm = formWith(p, "adviser_eval");
  await fill(evalForm, { adviser_eval: "P" });
  await expectSaved(await submit(p, evalForm.locator("button[type=submit]")));
});

test("documents: deployment, then evaluation once Monitoring is done; grade locked until all approved (C2)", async () => {
  test.setTimeout(240_000); // uploads and reviews: about 2 min on a production build, over the 120 s default
  const stages = (await docStages()).filter((x) => x.phase !== "pre");
  const c = await as("coordinator");
  await go(c, `/coordinator/students/${ids.placement}`);
  await expect(formWith(c, "presentation_score").locator("[name=final_grade]")).toBeDisabled();

  for (const st of stages.filter((x) => x.phase === "deployment")) {
    await expectSaved((await upload(st.stage_id, 1))!);
    await expectSaved(await review(st.stage_id, "approved"));
  }
  await tickPhase("deployment");
  for (const st of stages.filter((x) => x.phase !== "deployment")) {
    await expectSaved((await upload(st.stage_id, 1))!);
    await expectSaved(await review(st.stage_id, "approved"));
  }
  const approved = new Set((await db.from("student_stage_submission").select("stage_id").eq("placement_id", ids.placement).eq("status", "approved")).data!.map((x) => x.stage_id));
  expect((await docStages()).every((x) => approved.has(x.stage_id))).toBe(true);
});

test("ratings both ways, then the coordinator encodes the grade and the student sees it", async () => {
  const s = await as(UAT.studentEmail);
  await go(s, "/student/evaluation");
  for (const [p, value] of [[s, "4"]] as const) {
    const names = await p.$$eval("input[type=radio][name^=c_]", (r) => [...new Set(r.map((x) => (x as HTMLInputElement).name))]);
    const form = formWith(p, names[0]);
    for (const n of names) await pick(form.locator(`[name="${n}"][value="${value}"]`));
    await expectSaved(await submit(p, form.locator("button[type=submit]")));
  }
  const h = await as(UAT.supervisorEmail);
  await go(h, `/hte/trainees/${ids.placement}`);
  const names = await h.$$eval("input[type=radio][name^=c_]", (r) => [...new Set(r.map((x) => (x as HTMLInputElement).name))]);
  const perf = formWith(h, names[0]);
  for (const n of names) await pick(perf.locator(`[name="${n}"][value="5"]`));
  await expectSaved(await submit(h, perf.locator("button[type=submit]")));

  const c = await as("coordinator");
  await go(c, `/coordinator/students/${ids.placement}`);
  const grade = formWith(c, "presentation_score");
  await fill(grade, { presentation_score: "90", final_grade: "1.50" });
  await expectSaved(await submit(c, grade.locator("button[type=submit]")));
  await go(s, "/student");
  await expect(s.locator("main")).toContainText("1.50");
});

test("reports include the student; an announcement reaches them; deactivate blocks sign-in", async () => {
  const c = await as("coordinator");
  for (const url of ["/api/export/sip", "/api/export/report?r=summary", "/api/export/report?r=visits"]) {
    const res = await c.request.get(url);
    expect(res.status()).toBe(200);
    expect(await res.text()).toContain("UAT-TEST");
  }

  await go(c, "/coordinator/notifications");
  const form = formWith(c, "target");
  await fill(form, { target: "students", title: UAT.announcement, body: "UAT-TEST" });
  await expectSaved(await submit(c, form.locator("button[type=submit]")));
  expect((await db.from("notification").select("title").eq("user_id", ids.studentUser).eq("title", UAT.announcement)).data).toHaveLength(1);

  await go(c, `/coordinator/accounts?q=${encodeURIComponent(UAT.studentEmail)}`);
  const row = c.locator("tr").filter({ hasText: UAT.studentEmail }).first();
  await expectSaved(await submit(c, row.locator("form").filter({ has: c.locator('input[name=active][value="0"]') }).locator("button")));
  const ctx = await browser.newContext();
  const q = await ctx.newPage();
  await q.goto("/login");
  await q.fill("#email", UAT.studentEmail);
  await q.fill("#password", PASSWORD);
  await q.click("button[type=submit]");
  await q.waitForTimeout(4000);
  expect(new URL(q.url()).pathname).toBe("/login");
  await ctx.close();
});
