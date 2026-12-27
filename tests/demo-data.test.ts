// Defense demo data (PLT-3): the records the demo-data script writes are planned by a
// pure function, checked here before anything reaches the database. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
const { buildDemoPlan, DEMO_MARKERS } = await import("../scripts/demo-data-plan.mjs");
const { dtrHours } = await import("../lib/time.ts");

const TODAY = "2026-12-08";
const plan = buildDemoPlan(TODAY);
const current = plan.students.filter((s: { stage: string }) => s.stage !== "past");
const byStage = (stage: string) => plan.students.filter((s: { stage: string }) => s.stage === stage);
const PROGRAM_HOURS: Record<string, number | null> = { BSIT: null, BSCS: null, BMMA: 480, BSME: 480 };

test("stage counts", () => {
  assert.equal(byStage("pre").length, 6);
  assert.equal(byStage("during").length, 11);
  assert.equal(byStage("finished").length, 5);
  assert.equal(byStage("past").length, 3);
  assert.equal(current.length, 22);
});

test("every email is synthetic and every student number unique", () => {
  for (const p of [...plan.staff, ...plan.students]) assert.match(p.email, DEMO_MARKERS.userEmail, p.email);
  const numbers = plan.students.map((s: { studentNumber: string }) => s.studentNumber);
  assert.equal(new Set(numbers).size, numbers.length);
  for (const n of numbers) assert.match(n, /^2099-/);
  for (const c of plan.companies) assert.ok(DEMO_MARKERS.companyNames.includes(c.name), c.name);
});

test("dtr dates are weekdays inside the placement and not after today", () => {
  for (const s of plan.students) {
    const seen = new Set<string>();
    for (const d of s.dtr) {
      const day = new Date(`${d.date}T00:00:00Z`).getUTCDay();
      assert.ok(day >= 1 && day <= 5, `${s.email} ${d.date} is a weekend`);
      assert.ok(d.date >= s.placement.start_date, `${s.email} ${d.date} before start`);
      assert.ok(d.date <= s.placement.end_date && d.date < TODAY, `${s.email} ${d.date} after end or today`);
      assert.ok(!seen.has(d.date), `${s.email} ${d.date} twice`);
      seen.add(d.date);
    }
  }
});

test("dtr hours follow the lunch rule", () => {
  for (const s of plan.students) for (const d of s.dtr) assert.equal(d.hours, dtrHours(d.time_in, d.time_out));
});

test("rejections and returns have reasons", () => {
  let rejected = 0;
  let returned = 0;
  for (const s of plan.students) {
    for (const d of s.dtr.filter((x: { status: string }) => x.status === "rejected")) {
      rejected++;
      assert.ok(d.review_reason?.trim(), s.email);
    }
    for (const j of s.journals.filter((x: { status: string }) => x.status === "returned")) {
      returned++;
      assert.ok(j.adviser_remarks?.trim(), s.email);
    }
  }
  assert.ok(rejected >= 1 && returned >= 1);
});

test("journals are one per week, dated on a Monday", () => {
  for (const s of plan.students) {
    const weeks = s.journals.map((j: { week_date: string }) => j.week_date);
    assert.equal(new Set(weeks).size, weeks.length);
    for (const w of weeks) assert.equal(new Date(`${w}T00:00:00Z`).getUTCDay(), 1, `${s.email} ${w}`);
  }
});

test("finished and past students are complete", () => {
  for (const s of [...byStage("finished"), ...byStage("past")]) {
    const approved = s.dtr.filter((d: { status: string }) => d.status === "approved").reduce((n: number, d: { hours: number }) => n + d.hours, 0);
    const target = PROGRAM_HOURS[s.program];
    if (target !== null) assert.ok(approved >= target, `${s.email}: ${approved} < ${target}`);
    assert.equal(s.placement.required_hours, target);
    assert.deepEqual(s.phases, ["pre", "deployment", "monitoring", "evaluation"]);
    assert.ok(s.evaluation && s.grade, s.email);
    assert.equal(s.placement.status, "completed");
  }
});

test("map shows split colors", () => {
  const advisersByCompany = new Map<string, Set<string>>();
  for (const s of current) {
    if (!s.placement.company || !s.placement.adviser) continue;
    const set = advisersByCompany.get(s.placement.company) ?? new Set<string>();
    set.add(s.placement.adviser);
    advisersByCompany.set(s.placement.company, set);
  }
  assert.ok([...advisersByCompany.values()].filter((a) => a.size >= 2).length >= 3);
});

test("placements point to planned companies, advisers and sections", () => {
  const companies = new Set(plan.companies.map((c: { name: string }) => c.name));
  const advisers = new Set(plan.staff.filter((p: { role: string }) => p.role === "faculty").map((p: { email: string }) => p.email));
  const sections = new Set(plan.sections.map((x: { name: string }) => x.name));
  for (const s of plan.students) {
    if (s.placement.company) assert.ok(companies.has(s.placement.company), s.email);
    if (s.placement.adviser) assert.ok(advisers.has(s.placement.adviser), s.email);
    if (s.stage !== "past") assert.ok(sections.has(s.section ?? ""), `${s.email} ${s.section}`);
  }
});

test("visit and evaluation comments vary, so they don't read as copies", () => {
  const visits = plan.students.flatMap((s: { visits: { remarks: string; supervisor_feedback: string; company_strengths: string }[] }) => s.visits);
  for (const field of ["remarks", "supervisor_feedback", "company_strengths"] as const) {
    assert.ok(new Set(visits.map((v: Record<string, string>) => v[field])).size >= 4, field);
  }
  const evals = plan.students.flatMap((s: { evaluation: { hostComments: string; performanceRemarks: string } | null }) => (s.evaluation ? [s.evaluation] : []));
  assert.ok(new Set(evals.map((e) => e.hostComments)).size >= 4);
  assert.ok(new Set(evals.map((e) => e.performanceRemarks)).size >= 4);
});

test("no company's ratings page lists the same visit comment twice (finding F6b)", () => {
  const byCompany = new Map<string, { supervisor_feedback: string; company_strengths: string }[]>();
  for (const s of plan.students as { placement: { company: string | null } | null; visits: { supervisor_feedback: string; company_strengths: string }[] }[]) {
    if (!s.placement?.company) continue;
    byCompany.set(s.placement.company, [...(byCompany.get(s.placement.company) ?? []), ...s.visits]);
  }
  for (const [company, visits] of byCompany) {
    for (const field of ["supervisor_feedback", "company_strengths"] as const) {
      assert.equal(new Set(visits.map((v) => v[field])).size, visits.length, `${company} ${field}`);
    }
  }
});

test("no company gets the same student comment twice, across terms (finding F6c)", () => {
  const byCompany = new Map<string, string[]>();
  for (const s of plan.students as { placement: { company: string | null } | null; evaluation: { hostComments: string } | null }[]) {
    if (!s.placement?.company || !s.evaluation) continue;
    byCompany.set(s.placement.company, [...(byCompany.get(s.placement.company) ?? []), s.evaluation.hostComments]);
  }
  for (const [company, comments] of byCompany) assert.equal(new Set(comments).size, comments.length, company);
});

test("Gabriel's rejected day is his last reviewed day, near the top of his list (finding F10)", () => {
  const gabriel = plan.students.find((s: { email: string }) => s.email.startsWith("2099demo.gabriel@"));
  assert.ok(gabriel, "expected demo student Gabriel");
  const rejected = gabriel.dtr.filter((d: { status: string }) => d.status === "rejected");
  assert.equal(rejected.length, 1);
  const reviewed = gabriel.dtr.filter((d: { status: string }) => d.status !== "pending").map((d: { date: string }) => d.date);
  assert.equal(rejected[0].date, reviewed.at(-1));
  assert.equal(rejected[0].date, "2026-11-30");
});

type Timeline = Record<string, string | null | undefined> & { steps: Record<string, string | null | undefined> };
type Student = { email: string; stage: string; timeline: Timeline; placement: { start_date: string | null; end_date: string | null }; dtr: { date: string; hours: number }[]; journals: { submitted_at: string; rep_reviewed_at: string | null; reviewed_at: string | null }[] };

test("every placed student's steps run in order, before today (2026-12-13)", () => {
  for (const s of plan.students as unknown as Student[]) {
    if (!s.placement.start_date) continue;
    const t = s.timeline;
    const before = [t.qualified, t.assessment, t.steps.pre, t.requested, t.issued, t.answered, t.acceptance, t.adviserAssigned, s.placement.start_date];
    for (let n = 1; n < before.length; n++) assert.ok(before[n - 1]! < before[n]!, `${s.email}: step ${n - 1} (${before[n - 1]}) not before step ${n} (${before[n]})`);
    assert.ok(t.steps.deployment! < s.placement.start_date && t.steps.deployment! > t.adviserAssigned!, `${s.email} deployment steps`);
    if (s.stage === "during") continue;
    const after = [s.placement.end_date, t.hostEval, t.performance, t.presentation, t.adviserEval, t.grade, TODAY];
    for (let n = 1; n < after.length; n++) assert.ok(after[n - 1]! < after[n]!, `${s.email}: ${after[n - 1]} not before ${after[n]}`);
  }
});

test("deployed students are part-way; finished ones reached 480 h", () => {
  const hours = (s: Student) => s.dtr.reduce((n, d) => n + d.hours, 0);
  for (const s of byStage("during") as unknown as Student[]) assert.ok(hours(s) > 200 && hours(s) < 480, `${s.email}: ${hours(s)}`);
  for (const s of [...byStage("finished"), ...byStage("past")] as unknown as Student[]) {
    assert.ok(hours(s) >= 480, `${s.email}: ${hours(s)}`);
    assert.equal(s.placement.end_date, s.dtr.at(-1)!.date);
  }
});

test("journals are sent, then reviewed by the supervisor, then the adviser, never today or later", () => {
  for (const s of plan.students as unknown as Student[]) {
    for (const j of s.journals) {
      const times = [j.submitted_at, j.rep_reviewed_at, j.reviewed_at].filter(Boolean) as string[];
      for (let n = 1; n < times.length; n++) assert.ok(times[n - 1] < times[n], s.email);
      for (const t of times) assert.ok(t.slice(0, 10) < TODAY, `${s.email} ${t}`);
      if (j.reviewed_at) assert.ok(j.rep_reviewed_at, s.email);
    }
  }
});

test("same input, same plan", () => {
  assert.deepEqual(buildDemoPlan(TODAY), plan);
});
