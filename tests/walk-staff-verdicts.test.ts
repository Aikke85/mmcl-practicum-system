// Staff walkthrough fixes, decided on aike's delegation (2026-12-14: "Do all what you suggested").
// Source checks for wording and layout, unit tests for limits and counts. Synthetic data only. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

// ---- Practicum Adviser ----

test("AD3/AF1: the adviser home has no Notifications column; My students takes the full width", () => {
  const home = src("app/faculty/page.tsx");
  assert.doesNotMatch(home, /<Notifications /);
  assert.doesNotMatch(home, /lg:col-span-2/);
  // The section stays on one line ("BSIT-4A", not "BSIT- / 4A").
  assert.match(home, /<Td className="whitespace-nowrap">\{r\.section\?\.name \?\? "—"\}<\/Td>/);
});

test("AD3: the adviser's bell opens the pop-up, and See all updates has a page", () => {
  const layout = src("components/layout/PortalLayout.tsx");
  assert.match(layout, /profile\.role === "student" \|\| profile\.role === "faculty"/);
  const updates = src("app/faculty/updates/page.tsx");
  assert.match(updates, /requireRole\("faculty"\)/);
  assert.match(updates, /back="\/faculty\/updates"/);
});

test("AF2/HF2: no announcement page says students see it on their dashboard", () => {
  for (const path of ["app/faculty/announcements/page.tsx", "app/hte/announcements/page.tsx"]) {
    const page = src(path);
    assert.doesNotMatch(page, /on their dashboard/, path);
    assert.match(page, /They get it as a notification under the bell\./, path);
  }
});

test("AF3: the adviser's student page shows the last 7 days with Show all, and Evaluations above the P/F/C form", () => {
  const page = src("app/faculty/students/[id]/page.tsx");
  assert.match(page, /timeRecords\.slice\(0, 7\)/);
  assert.match(page, /<details[^>]*>\s*<summary[^>]*>\s*Show all \{b\.timeRecords\.length\} days/);
  assert.ok(page.indexOf('id="evaluations"') < page.indexOf('id="evaluation"'), "Evaluations comes before Your evaluation");
});

test("AF4: the FAQ names the button the adviser sees, Log a visit", () => {
  const faq = src("app/faq/page.tsx");
  assert.doesNotMatch(faq, /Log a company visit/);
  assert.match(faq, /use Log a visit under Company visits/);
});

// ---- Company Supervisor (and every staff role) ----

test("HF1 (2026-12-14, aike: do what you recommend): the supervisor home has no Notifications column; the bell has them", () => {
  const home = src("app/hte/page.tsx");
  assert.doesNotMatch(home, /<Notifications /);
  assert.doesNotMatch(home, /lg:col-span-2/);
  const layout = src("components/layout/PortalLayout.tsx");
  assert.match(layout, /profile\.role === "hte"/);
  const updates = src("app/hte/updates/page.tsx");
  assert.match(updates, /requireRole\("hte"\)/);
  assert.match(updates, /back="\/hte\/updates"/);
  assert.match(src("components/layout/RoleShell.tsx"), /pathname === "\/hte\/updates"/);
});

test("XF1: every role's menu is quiet; the bell carries the unread count", () => {
  const shell = src("components/layout/RoleShell.tsx");
  assert.match(shell, /badge: unread, quietBadge: true/);
  assert.doesNotMatch(shell, /quietBadge: role === "student"/);
});

test("HF3: a day's rejection reason is limited to 300 on the server, as in the form; a journal's to 500", async () => {
  const { supervisorDayReviewSchema, supervisorReviewSchema } = await import("../lib/schemas.ts");
  const ok = (schema: typeof supervisorReviewSchema, n: number) => schema.safeParse({ decision: "rejected", reason: "x".repeat(n) }).success;
  assert.equal(ok(supervisorDayReviewSchema, 300), true);
  assert.equal(ok(supervisorDayReviewSchema, 301), false);
  assert.equal(ok(supervisorReviewSchema, 500), true);
  assert.equal(ok(supervisorReviewSchema, 501), false);
  const actions = src("app/hte/actions.ts");
  assert.match(actions, /validate\(supervisorDayReviewSchema, form\)/);
  assert.match(actions, /tooLongProblem\(\[\["The reason", reason, 300\]\]\)/);
  const form = src("components/practicum/SupervisorReviewForm.tsx");
  assert.match(form, /maxLength=\{kind === "dtr" \? 300 : 500\}/);
});

// ---- Practicum Coordinator ----

test("CD1: adviser endorsement counts one mark per student, from the latest visit", async () => {
  const { endorsementMarks } = await import("../lib/endorsement-marks.ts");
  const v = (placement_id: string, visit_date: string, endorse_next_batch: "yes" | "no" | "undecided") => ({ placement_id, visit_date, created_at: `${visit_date}T08:00:00Z`, endorse_next_batch });
  // Every visit in every term used to count (San Pedro Pixel Studio showed "7 yes · 0 no": 7 visits to 5 students over two terms).
  // Here: 4 students, 7 visits, and one student's latest visit said no.
  const visits = [
    v("a", "2026-10-01", "yes"), v("a", "2026-11-01", "yes"),
    v("b", "2026-10-02", "yes"), v("b", "2026-11-02", "yes"),
    v("c", "2026-10-03", "yes"),
    v("d", "2026-10-04", "yes"), v("d", "2026-11-04", "no"),
  ];
  assert.deepEqual(endorsementMarks(["a", "b", "c", "d"], visits), { yes: 3, no: 1 });
  // Only this term's students count: a placement outside the list is ignored.
  assert.deepEqual(endorsementMarks(["a"], visits), { yes: 1, no: 0 });
  // Undecided is neither.
  assert.deepEqual(endorsementMarks(["e"], [v("e", "2026-10-01", "undecided")]), { yes: 0, no: 0 });
  // The dashboard's numbers come from this function, for this term's placements.
  const reports = src("lib/reports.ts");
  assert.match(reports, /endorsementMarks\(/);
  assert.match(reports, /termPlacementIds/);
});

test("CF3: the host-ratings endorsement value stays on one line on a phone", () => {
  const page = src("app/coordinator/page.tsx");
  assert.match(page, /<span className="inline-block whitespace-nowrap">\{`\$\{s\.endorseYes\} yes · \$\{s\.endorseNo\} no`\}<\/span>/);
  // The cause: a two-line floated label hung into the next row. Each phone-card row now contains its float.
  assert.match(src("app/globals.css"), /\.rtable tbody > tr > td \{[^}]*display: flow-root;/);
});

test("CF1: on a phone the Audit Log's Details line wraps; from sm up it is cut with its full text in the title", () => {
  const page = src("app/coordinator/audit/page.tsx");
  assert.match(page, /className="block break-words sm:inline-block sm:max-w-\[260px\] sm:truncate sm:align-bottom" title=\{detailsText\(row\.details\)\}/);
});

// ---- OSPGE ----

test("OF1: the Postings page says the OSPGE manages postings", () => {
  const page = src("app/coordinator/postings/page.tsx").replace(/\s+/g, " ");
  assert.doesNotMatch(page, /managed by the administrator\./);
  assert.match(page, /Postings for every program are managed by the OSPGE \(the administrator can too\)\./);
});

// ---- Administrator ----

const FORM_OF: Record<string, string> = {
  department: "saveDepartment",
  program: "saveProgram",
  term: "saveTerm",
  stage: "saveStage",
  criterion: "saveCriterion",
  assessment: "saveAssessment",
};

test("MF1: every Settings text field's server limit equals its form maxLength", async () => {
  const { SETTINGS_FIELDS } = await import("../lib/settings-rules.ts");
  const page = src("app/coordinator/settings/page.tsx");
  for (const [kind, action] of Object.entries(FORM_OF)) {
    const forms = page.split(`<form action={${action}}`).slice(1).map((s) => s.slice(0, s.indexOf("</form>")));
    assert.ok(forms.length > 0, `${action} form found`);
    const fields = SETTINGS_FIELDS[kind as keyof typeof SETTINGS_FIELDS];
    assert.ok(fields, `${kind} has server limits`);
    for (const f of forms) {
      // Every field with a maxLength in the form has the same limit on the server...
      for (const m of f.matchAll(/<(?:Input|Textarea)\b[^>]*?name="([a-z_]+)"[^>]*?maxLength=\{(\d+)\}/g)) {
        const server = fields.find(([name]) => name === m[1]);
        assert.ok(server, `${kind}.${m[1]} has a server limit`);
        assert.equal(server![2], Number(m[2]), `${kind}.${m[1]}`);
      }
    }
  }
});

test("MF1: the server refuses one character over each Settings limit and accepts the limit", async () => {
  const { SETTINGS_FIELDS, settingsTooLong } = await import("../lib/settings-rules.ts");
  for (const [kind, fields] of Object.entries(SETTINGS_FIELDS)) {
    for (const [name, label, max] of fields) {
      const form = (n: number) => (field: string) => (field === name ? "x".repeat(n) : "ok");
      assert.equal(settingsTooLong(kind as keyof typeof SETTINGS_FIELDS, form(max)), null, `${kind}.${name} at ${max}`);
      assert.equal(settingsTooLong(kind as keyof typeof SETTINGS_FIELDS, form(max + 1)), `${label} must be ${max.toLocaleString("en-US")} characters or fewer.`);
    }
  }
  // Each save action checks its fields.
  const actions = src("app/coordinator/actions.ts");
  for (const [kind, action] of Object.entries(FORM_OF)) {
    const body = actions.slice(actions.indexOf(`export async function ${action}(`), actions.indexOf("\nexport ", actions.indexOf(`export async function ${action}(`) + 1));
    assert.match(body, new RegExp(`settingsTooLong\\("${kind}"`), action);
  }
});
