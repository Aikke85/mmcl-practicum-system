// Company map pins (MAP-2 to MAP-7, docs/system-definition.md 4.4). Synthetic data only. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
const {
  UNASSIGNED_COLOR,
  ADVISER_PALETTE,
  adviserColors,
  plainPins,
  coordinatorPins,
  adviserPins,
  unlocatedCompanies,
  legend,
  mapAdvisers,
  assignableAdvisers,
} = await import("../lib/map.ts");

type Moa = "active" | "pending" | "expired" | "none";

function company(id: string, lat: number | null, lng: number | null, moa: Moa = "active") {
  return {
    id,
    name: `Company ${id}`,
    industry: "IT",
    address: "1 Sample St",
    city: "Sample City",
    lat,
    lng,
    contact_person: null,
    contact_position: null,
    contact_email: null,
    contact_number: null,
    description: null,
    slots: null,
    competency_requirements: {},
    skill_tags: [],
    moa_id: null,
    moa_status: moa,
    moa_signed_on: null,
    moa_expires_on: null,
  };
}

const companies = {
  X: company("X", 14.5, 121.0),
  Y: company("Y", 14.6, 121.1),
  N: company("N", null, null),
};

type Status = "pending" | "endorsed" | "deployed" | "completed" | "not_completed" | "withdrawn";

function row(id: string, companyId: keyof typeof companies | null, adviserId: string | null, status: Status = "deployed") {
  return {
    id,
    status,
    adviser_id: adviserId,
    student: { full_name: `Student ${id}`, program_id: "IT" as string | null },
    company: companyId ? companies[companyId] : null,
  };
}

test("adviserColors: sorted ids get the palette in order", () => {
  const colors = adviserColors(["b", "a"]);
  assert.equal(colors.get("a"), ADVISER_PALETTE[0]);
  assert.equal(colors.get("b"), ADVISER_PALETTE[1]);
});

test("adviserColors: the 9th adviser wraps to the first color", () => {
  const ids = ["a1", "a2", "a3", "a4", "a5", "a6", "a7", "a8", "a9"];
  const colors = adviserColors(ids);
  assert.equal(colors.get("a9"), ADVISER_PALETTE[0]);
});

test("plainPins: only active-MOA companies with coordinates, postings grouped", () => {
  const list = [companies.X, companies.N, company("P", 14.7, 121.2, "pending"), companies.Y];
  const pins = plainPins(list, [
    { company_id: "X", title: "Web intern" },
    { company_id: "P", title: "Hidden" },
  ]);
  assert.deepEqual(pins.map((p) => p.companyId), ["X", "Y"]);
  assert.deepEqual(pins[0].postings, ["Web intern"]);
  assert.deepEqual(pins[1].postings, []);
  assert.deepEqual(pins[0].students, []);
  assert.equal(pins[0].visit, null);
});

test("coordinatorPins: mixed advisers make a split pin, adviser color first", () => {
  const colors = adviserColors(["a"]);
  const pins = coordinatorPins([row("1", "X", "a"), row("2", "X", null)], colors);
  assert.equal(pins.length, 1);
  assert.equal(pins[0].students.length, 2);
  assert.deepEqual(pins[0].colors, [colors.get("a"), UNASSIGNED_COLOR]);
});

test("coordinatorPins: all unassigned is gray, one adviser is one color", () => {
  const colors = adviserColors(["a"]);
  const pins = coordinatorPins([row("1", "X", null), row("2", "X", null), row("3", "Y", "a"), row("4", "Y", "a")], colors);
  assert.deepEqual(pins.find((p) => p.companyId === "X")!.colors, []);
  assert.deepEqual(pins.find((p) => p.companyId === "Y")!.colors, [colors.get("a")]);
});

test("withdrawnLeftOut: a withdrawn student adds no student and no pin", () => {
  const colors = adviserColors(["a"]);
  assert.deepEqual(coordinatorPins([row("1", "X", "a", "withdrawn")], colors), []);
  const pins = coordinatorPins([row("1", "X", "a", "withdrawn"), row("2", "X", "a")], colors);
  assert.equal(pins[0].students.length, 1);
  assert.equal(legend([row("1", "X", "a", "withdrawn")], [{ adviserId: "a", name: "Adviser A" }], colors)[0].count, 0);
});

test("pinsSkipUnlocated: no coordinates means no pin, listed once by name", () => {
  const colors = adviserColors([]);
  const rows = [row("1", "N", null), row("2", "N", null), row("3", null, null), row("4", "X", null)];
  const pins = coordinatorPins(rows, colors);
  assert.deepEqual(pins.map((p) => p.companyId), ["X"]);
  assert.deepEqual(unlocatedCompanies(rows), ["Company N"]);
});

test("adviserPins: visited, partly and not visited", () => {
  const rows = [row("1", "X", "a"), row("2", "X", "a"), row("3", "Y", "a")];
  assert.equal(adviserPins(rows, new Set(["1", "2"])).find((p) => p.companyId === "X")!.visit, "visited");
  assert.equal(adviserPins(rows, new Set(["1"])).find((p) => p.companyId === "X")!.visit, "partly");
  const pins = adviserPins(rows, new Set());
  assert.equal(pins.find((p) => p.companyId === "Y")!.visit, "not_visited");
  assert.equal(pins.find((p) => p.companyId === "X")!.students[0].visited, false);
});

test("legend: one row per adviser in palette order, gray row only when needed", () => {
  const colors = adviserColors(["a", "b"]);
  const advisers = [
    { adviserId: "b", name: "Adviser B" },
    { adviserId: "a", name: "Adviser A" },
  ];
  const rows = [row("1", "X", "a"), row("2", "Y", "a"), row("3", "X", "b"), row("4", "X", null)];
  assert.deepEqual(legend(rows, advisers, colors), [
    { adviserId: "a", name: "Adviser A", color: ADVISER_PALETTE[0], count: 2 },
    { adviserId: "b", name: "Adviser B", color: ADVISER_PALETTE[1], count: 1 },
    { adviserId: null, name: "No adviser yet", color: UNASSIGNED_COLOR, count: 1 },
  ]);
  const noGray = legend([row("1", "X", "a")], advisers, colors);
  assert.equal(noGray.some((r) => r.adviserId === null), false);
});

// Review I-5: a deactivated adviser keeps their students. They must keep a color and a legend row,
// not turn gray ("No adviser yet") and vanish from the legend.
test("mapAdvisers: active advisers plus any adviser still on a placement, marked inactive", () => {
  const profiles = [
    { adviser_id: "a", full_name: "Adviser A", active: true, program_id: "IT" },
    { adviser_id: "z", full_name: "Adviser Z", active: false, program_id: "IT" },
    { adviser_id: "q", full_name: "Adviser Q", active: false, program_id: "IT" },
  ];
  const list = mapAdvisers([row("1", "X", "z"), row("2", "X", "a")], profiles);
  assert.deepEqual(list, [
    { adviserId: "a", name: "Adviser A" },
    { adviserId: "z", name: "Adviser Z (inactive)" },
  ]);
  const colors = adviserColors(list.map((a) => a.adviserId));
  const pin = coordinatorPins([row("1", "X", "z")], colors)[0];
  assert.deepEqual(pin.colors, [colors.get("z")]);
  assert.equal(legend([row("1", "X", "z")], list, colors).find((r) => r.adviserId === "z")!.count, 1);
});

// Review I-4: the popup assigns every unassigned student at a company at once, so only advisers of
// that one program may be offered; students from two programs get no form (the action would half-fail).
test("assignableAdvisers: only the program of the unassigned students, none when programs differ", () => {
  const advisers = [
    { adviserId: "a", label: "A", programId: "IT" },
    { adviserId: "b", label: "B", programId: "CS" },
  ];
  const cs = { ...row("3", "X", null), student: { full_name: "Student 3", program_id: "CS" } };
  const colors = adviserColors(["a"]);
  const one = coordinatorPins([row("1", "X", null), row("2", "X", "a")], colors)[0];
  assert.deepEqual(assignableAdvisers(one, advisers).map((a) => a.adviserId), ["a"]);
  const mixed = coordinatorPins([row("1", "X", null), cs], colors)[0];
  assert.deepEqual(assignableAdvisers(mixed, advisers), []);
  const none = coordinatorPins([row("2", "X", "a")], colors)[0];
  assert.deepEqual(assignableAdvisers(none, advisers), []);
});

// Pins that would touch at the current zoom are drawn as one group badge (WCAG 2.5.8 target size).
const { groupClosePins, GROUP_SIZE } = await import("../lib/map.ts");
const at = (id: string, x: number, y: number, size = 26) => ({ id, x, y, size });

test("groupClosePins: pins far apart stay on their own", () => {
  assert.deepEqual(groupClosePins([at("a", 0, 0), at("b", 100, 0)]), [["a"], ["b"]]);
});

test("groupClosePins: pins that touch are grouped (the Bayside and NorthPeak case)", () => {
  // Measured on /coordinator/faculty: 28 px and 26 px badges, 27 px apart.
  assert.deepEqual(groupClosePins([at("bayside", 846, 387, 28), at("northpeak", 829, 408, 26), at("silang", 746, 448)]), [["bayside", "northpeak"], ["silang"]]);
});

test("groupClosePins: a 4 px gap is kept between badges", () => {
  assert.deepEqual(groupClosePins([at("a", 0, 0, 24), at("b", 27, 0, 24)]), [["a", "b"]]);
  assert.deepEqual(groupClosePins([at("a", 0, 0, 24), at("b", 28, 0, 24)]), [["a"], ["b"]]);
});

test("groupClosePins: a group that then touches another pin takes it in", () => {
  // a and b merge; c is 31 px from a and b's badges' edges allow it, but the bigger group badge
  // (GROUP_SIZE, centred at x=14) reaches it.
  assert.equal(GROUP_SIZE, 32);
  assert.deepEqual(groupClosePins([at("a", 0, 0), at("b", 28, 0)]), [["a", "b"]]);
  assert.deepEqual(groupClosePins([at("a", 0, 0), at("b", 28, 0), at("c", 14, 28)]), [["a", "b", "c"]]);
});

test("groupClosePins: same spot never loses a pin", () => {
  assert.deepEqual(groupClosePins([at("a", 5, 5), at("b", 5, 5)]), [["a", "b"]]);
  assert.deepEqual(groupClosePins([]), []);
});
