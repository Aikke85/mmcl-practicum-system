// Consolidated company ratings (POST-8, POST-10, docs/system-definition.md 4.3). Synthetic data only. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
const summary = await import("../lib/company-ratings.ts");
const { consolidateRatings, criterionAverages, criterionSections, latestRecommendations } = summary;

function company(id: string, name: string) {
  return {
    id,
    name,
    industry: "IT",
    address: null,
    city: null,
    lat: null,
    lng: null,
    contact_person: null,
    contact_position: null,
    contact_email: null,
    contact_number: null,
    description: null,
    slots: null,
    competency_requirements: {},
    skill_tags: [],
    moa_id: null,
    moa_status: "active" as const,
    moa_signed_on: null,
    moa_expires_on: null,
  };
}

const criteria = [
  { id: "c2", kind: "host" as const, sort: 2, label: "Supervision", source: null, active: true, section: null },
  { id: "c1", kind: "host" as const, sort: 1, label: "Tasks matched the plan", source: null, active: true, section: null },
];

function evaluation(id: string, placement: string, kind: "host" | "performance", ratings: Record<string, number | null>, comments: string | null = null) {
  const xs = Object.values(ratings).filter((v): v is number => v !== null);
  return { id, placement_id: placement, kind, evaluator_id: "e", ratings, average: xs.reduce((a, b) => a + b, 0) / xs.length, comments, created_at: "2026-11-01T00:00:00Z" };
}

function visit(id: string, placement: string, adviser: string, date: string | null, mark: "yes" | "no" | "undecided", extra: { strengths?: string; feedback?: string; created?: string } = {}) {
  return {
    id,
    placement_id: placement,
    adviser_id: adviser,
    visit_date: date,
    mode: "on-site" as const,
    observations: "ok",
    supervisor_feedback: extra.feedback ?? null,
    company_strengths: extra.strengths ?? null,
    endorse_next_batch: mark,
    proof_path: null,
    proof_name: null,
    proof_hmac: null,
    created_at: extra.created ?? `${date ?? "2026-01-01"}T00:00:00Z`,
  };
}

const names: Record<string, string> = { a1: "Adviser Bravo", a2: "Adviser Alpha" };
const adviserName = (id: string) => names[id] ?? "Unknown adviser";

test("criterionAverages averages each criterion in the settings order and names removed ones", () => {
  const out = criterionAverages(
    [evaluation("h1", "p1", "host", { c1: 4, c2: 5 }), evaluation("h2", "p2", "host", { c1: 2, c2: 3, gone: 1 })],
    criteria,
  );
  assert.deepEqual(out, [
    { label: "Tasks matched the plan", average: 3, count: 2 },
    { label: "Supervision", average: 4, count: 2 },
    { label: "Removed criterion", average: 1, count: 1 },
  ]);
});

// OVPAA-030K: NA is stored as null and must not count as a zero.
test("criterionAverages leaves NA answers out of the average and the count", () => {
  const out = criterionAverages([evaluation("h1", "p1", "host", { c1: 4, c2: null }), evaluation("h2", "p2", "host", { c1: 2, c2: 5 })], criteria);
  assert.deepEqual(out, [
    { label: "Tasks matched the plan", average: 3, count: 2 },
    { label: "Supervision", average: 5, count: 1 },
  ]);
});

test("criterionSections groups by heading in the settings order", () => {
  const c = (id: string, sort: number, section: string | null) => ({ id, kind: "host" as const, sort, label: id, source: null, active: true, section });
  const out = criterionSections([c("b1", 200, "Part II"), c("a1", 100, "Part I"), c("a2", 101, "Part I"), c("x", 300, " ")]);
  assert.deepEqual(
    out.map((g) => [g.section, g.items.map((i) => i.id)]),
    [["Part I", ["a1", "a2"]], ["Part II", ["b1"]], [null, ["x"]]],
  );
});

test("latestRecommendations keeps each adviser's most recent mark, sorted by name", () => {
  const out = latestRecommendations(
    [
      visit("v1", "p1", "a1", "2026-10-01", "yes"),
      visit("v2", "p1", "a1", "2026-11-01", "no"),
      visit("v3", "p2", "a2", "2026-09-01", "undecided"),
      // Same date: the one logged later wins.
      visit("v4", "p2", "a2", "2026-09-01", "yes", { created: "2026-09-01T09:00:00Z" }),
    ],
    adviserName,
  );
  assert.deepEqual(out, [
    { adviser: "Adviser Alpha", mark: "yes", date: "2026-09-01" },
    { adviser: "Adviser Bravo", mark: "no", date: "2026-11-01" },
  ]);
});

test("consolidateRatings sums one company's evaluations, comments and recommendations", () => {
  const [r] = consolidateRatings({
    companies: [company("k1", "Sample Co")],
    placements: [
      { id: "p1", company_id: "k1" },
      { id: "p2", company_id: "k1" },
    ],
    evaluations: [
      evaluation("h1", "p1", "host", { c1: 4, c2: 4 }, "Good mentors"),
      evaluation("h2", "p2", "host", { c1: 2, c2: 2 }, "  "),
      evaluation("f1", "p1", "performance", { x: 5 }),
    ],
    visits: [
      visit("v1", "p1", "a1", "2026-10-01", "yes", { strengths: "Clear training plan", feedback: "Punctual trainee" }),
      visit("v2", "p2", "a2", "2026-10-02", "undecided"),
    ],
    criteria,
    adviserName,
  });
  assert.equal(r.trainees, 2);
  assert.equal(r.host.average, 3);
  assert.equal(r.host.count, 2);
  assert.deepEqual(r.host.comments, ["Good mentors"]);
  assert.deepEqual(r.performance, { average: 5, count: 1 });
  assert.deepEqual(r.adviserComments, ["Clear training plan"]);
  assert.deepEqual(r.supervisorFeedback, ["Punctual trainee"]);
  assert.equal(r.visits, 2);
  assert.deepEqual({ yes: r.recommend.yes, no: r.recommend.no, undecided: r.recommend.undecided }, { yes: 1, no: 0, undecided: 1 });
  assert.equal(r.recommend.latest.length, 2);
});

test("consolidateRatings leaves out companies without trainees and keeps companies apart", () => {
  const out = consolidateRatings({
    companies: [company("k2", "Zeta Co"), company("k1", "Alpha Co"), company("k3", "Empty Co")],
    placements: [
      { id: "p1", company_id: "k1" },
      { id: "p2", company_id: "k2" },
      { id: "p3", company_id: null },
    ],
    evaluations: [evaluation("h1", "p1", "host", { c1: 5 }), evaluation("h2", "p2", "host", { c1: 1 })],
    visits: [visit("v1", "p2", "a1", "2026-10-01", "no")],
    criteria,
    adviserName,
  });
  assert.deepEqual(out.map((r) => r.company.name), ["Alpha Co", "Zeta Co"]);
  assert.equal(out[0].host.average, 5);
  assert.equal(out[0].recommend.no, 0);
  assert.equal(out[1].host.average, 1);
  assert.equal(out[1].recommend.no, 1);
});

test("consolidateRatings reports no average when nothing was submitted", () => {
  const [r] = consolidateRatings({
    companies: [company("k1", "Sample Co")],
    placements: [{ id: "p1", company_id: "k1" }],
    evaluations: [],
    visits: [],
    criteria,
    adviserName,
  });
  assert.equal(r.host.average, null);
  assert.equal(r.performance.average, null);
  assert.deepEqual(r.host.criteria, []);
  assert.deepEqual(r.recommend.latest, []);
});

test("PRE-13: students see a company's average only from 3 ratings up, per company", () => {
  const { studentRatingSummary } = summary;
  const placements = [
    { id: "p1", company_id: "c1" },
    { id: "p2", company_id: "c1" },
    { id: "p3", company_id: "c1" },
    { id: "p4", company_id: "c2" },
    { id: "p5", company_id: "c2" },
  ];
  const ratings = [
    { placement_id: "p1", average: 4 },
    { placement_id: "p2", average: 5 },
    { placement_id: "p3", average: 3 },
    { placement_id: "p4", average: 5 },
    { placement_id: "p5", average: 1 },
  ];
  const out = studentRatingSummary(placements, ratings);
  assert.deepEqual(out.get("c1"), { average: 4, count: 3 });
  assert.equal(out.has("c2"), false, "two ratings could point to the students who gave them");
});
