// The company map (docs/system-definition.md 4.4, MAP-2 to MAP-7, 2026-11-27).
// Pin counts are checked against the database. The assignment test changes Gian's adviser and
// restores it in `finally`; nothing else is written.
import { expect, test, type Page } from "@playwright/test";
import { ACCOUNTS, DEMO, db, signIn } from "./helpers";

type Row = Record<string, unknown>;

const todayManila = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });

async function currentTermId() {
  const { data } = await db.from("term").select("term_id").order("is_current", { ascending: false }).order("created_at", { ascending: false }).limit(1).single();
  return data!.term_id as string;
}

async function inactiveStudentIds() {
  const { data: users } = await db.from("users").select("user_id").eq("role", "student").neq("status", "active");
  const ids = (users ?? []).map((u) => u.user_id as string);
  if (!ids.length) return new Set<string>();
  const { data } = await db.from("student").select("student_id").in("user_id", ids);
  return new Set((data ?? []).map((r) => r.student_id as string));
}

async function locatedCompanyIds(ids: string[]) {
  if (!ids.length) return new Set<string>();
  const { data } = await db.from("hte_company").select("hte_id").in("hte_id", ids).not("lat", "is", null).not("lng", "is", null);
  return new Set((data ?? []).map((c) => c.hte_id as string));
}

/** Current-term, non-withdrawn placements of active students matching the filter. */
async function placements(filter: { studentIds?: string[]; adviserId?: string }) {
  let q = db.from("placement").select("placement_id, student_id, hte_id, adviser_id, status").eq("term_id", await currentTermId()).neq("status", "withdrawn");
  if (filter.studentIds) q = q.in("student_id", filter.studentIds);
  if (filter.adviserId) q = q.eq("adviser_id", filter.adviserId);
  const [{ data }, inactive] = await Promise.all([q, inactiveStudentIds()]);
  return ((data ?? []) as Row[]).filter((p) => !inactive.has(p.student_id as string));
}

async function coordinatorCompanyIds() {
  const { data: user } = await db.from("users").select("user_id").eq("email", ACCOUNTS.coordinator).single();
  const { data: pc } = await db.from("practicum_coordinator").select("program_id").eq("user_id", user!.user_id).single();
  const { data: students } = await db.from("student").select("student_id").eq("program_id", pc!.program_id);
  const rows = await placements({ studentIds: (students ?? []).map((s) => s.student_id as string) });
  return locatedCompanyIds([...new Set(rows.map((r) => r.hte_id as string).filter(Boolean))]);
}

async function demoAdviserId() {
  const { data: user } = await db.from("users").select("user_id").eq("email", ACCOUNTS.adviser).single();
  const { data } = await db.from("faculty_adviser").select("adviser_id").eq("user_id", user!.user_id).single();
  return data!.adviser_id as string;
}

/** Active-MOA companies with coordinates (latest MOA by signing date, as lib/db.ts listCompanies). */
async function activeMoaLocatedCount() {
  const [{ data: companies }, { data: moas }] = await Promise.all([
    db.from("hte_company").select("hte_id").not("lat", "is", null).not("lng", "is", null),
    db.from("moa").select("hte_id, status, date_signed, expiry_date"),
  ]);
  const latest = new Map<string, Row>();
  for (const m of (moas ?? []) as Row[]) {
    const prev = latest.get(m.hte_id as string);
    if (!prev || ((m.date_signed as string) ?? "") > ((prev.date_signed as string) ?? "")) latest.set(m.hte_id as string, m);
  }
  const today = todayManila();
  return (companies ?? []).filter((c) => {
    const m = latest.get(c.hte_id as string);
    return m?.status === "active" && !(m.expiry_date && (m.expiry_date as string) < today);
  }).length;
}

const pins = (page: Page) => page.locator(".leaflet-marker-pane .practicum-pin");
// Companies too close to tell apart at the current zoom share one group badge (WCAG 2.5.8).
const groups = (page: Page) => page.locator(".leaflet-marker-pane .practicum-group");

/** Companies on the map: their own pins plus the ones inside group badges. */
async function companiesShown(page: Page) {
  const grouped = await groups(page).locator("[data-count]").evaluateAll((els) => els.reduce((n, e) => n + Number(e.getAttribute("data-count")), 0));
  return (await pins(page).count()) + grouped;
}

/** The company's own pin; taps the group badge holding it until the map has zoomed in far enough. */
async function reveal(page: Page, name: string) {
  const pin = page.locator(`.leaflet-marker-pane .practicum-pin[title^="${name},"], .leaflet-marker-pane .practicum-pin[title="${name}"]`);
  const group = page.locator(`.leaflet-marker-pane .practicum-group[title*="${name}"]`);
  // The map opens at one zoom, then fits its companies and regroups: wait until that is done.
  await page.waitForLoadState("networkidle");
  await pin.or(group).first().waitFor();
  for (let i = 0; i < 6 && !(await pin.count()); i++) {
    await group.first().dispatchEvent("click");
    await pin.or(group).first().waitFor();
    await page.waitForTimeout(300);
  }
  await expect(pin).toHaveCount(1);
  return pin;
}

test("coordinator sees one pin per company with their students", async ({ page }) => {
  const expected = (await coordinatorCompanyIds()).size;
  await signIn(page, "coordinator");
  await page.goto("/coordinator/faculty");
  await expect(page.getByRole("button", { name: "Assignments" })).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => companiesShown(page)).toBe(expected);
  await expect(page.getByText("Advisers", { exact: true })).toBeVisible();
  // Review I-1: a screen reader hears the company and count, not just the number on the badge.
  const title = (await pins(page).first().getAttribute("title"))!;
  expect(title).toMatch(/, \d+ students?$/);
  await expect(page.getByRole("button", { name: title, exact: true })).toHaveCount(1);
});

test("close companies share a group badge that zooms in on tap", async ({ page }) => {
  await signIn(page, "coordinator");
  await page.goto("/coordinator/faculty");
  await page.waitForLoadState("networkidle"); // the map has fitted its companies
  test.skip((await groups(page).count()) === 0, "no two companies are close together at the starting zoom");
  const group = groups(page).first();
  const title = (await group.getAttribute("title"))!;
  const n = Number(await group.locator("[data-count]").getAttribute("data-count"));
  expect(title.startsWith(`${n} companies close together: `) && title.endsWith(". Select to zoom in")).toBe(true);
  const first = title.slice(title.indexOf(": ") + 2).split(", ")[0];
  await expect(page.getByRole("button", { name: title, exact: true })).toHaveCount(1);
  // The badge is a whole tap target: nothing else on the map covers its centre.
  const covered = await group.evaluate((el) => {
    const b = el.getBoundingClientRect();
    const top = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
    return !el.contains(top);
  });
  expect(covered).toBe(false);
  await reveal(page, first);
});

// The restore runs in afterEach: a try/finally in the test body did not run when the test timed out,
// and left Gian without an adviser for the rest of the suite (lessons-learned 2026-12-08).
let undoAssign: (() => Promise<void>) | null = null;
test.afterEach(async () => {
  await undoAssign?.();
  undoAssign = null;
});

test("assigning from a pin colors it", async ({ page }) => {
  const { data: original } = await db.from("placement").select("adviser_id, hte_id").eq("placement_id", DEMO.gian).single();
  const adviserId = await demoAdviserId();
  const { data: company } = await db.from("hte_company").select("name, lat, lng").eq("hte_id", original!.hte_id).single();
  test.skip(company?.lat == null || company?.lng == null, "Gian's company has no location");
  // Review I-3: the button assigns every unassigned student at the company, so remember all of them.
  const termId = await currentTermId();
  const { data: alreadyUnassigned } = await db.from("placement").select("placement_id").eq("term_id", termId).eq("hte_id", original!.hte_id).is("adviser_id", null).neq("status", "withdrawn");
  const restore = (alreadyUnassigned ?? []).map((p) => p.placement_id as string);
  const started = new Date().toISOString();
  undoAssign = async () => {
    await db.from("placement").update({ adviser_id: original!.adviser_id }).eq("placement_id", DEMO.gian);
    if (restore.length) await db.from("placement").update({ adviser_id: null }).in("placement_id", restore);
    // The assignment notifies the students and the adviser; those notices name no student, so a cleanup
    // script cannot find them later (walk finding C4: 14 had piled up on the demo adviser).
    await db
      .from("notification")
      .delete()
      .in("title", ["Your practicum adviser was assigned", "1 practicum student was assigned to you"])
      .gte("created_at", started);
    await db.from("notification").delete().like("title", "% practicum students were assigned to you").gte("created_at", started);
  };
  {
    await db.from("placement").update({ adviser_id: null }).eq("placement_id", DEMO.gian);
    await signIn(page, "coordinator");
    await page.goto("/coordinator/faculty");
    const pin = await reveal(page, company!.name);
    const n = Number(/, (\d+) students?$/.exec((await pin.getAttribute("title"))!)![1]);
    const unassignedHere = (await placements({})).filter((p) => p.hte_id === original!.hte_id && !p.adviser_id).length;
    const legendRow = page.locator(`[data-testid="map-legend"] li[data-adviser="${adviserId}"]`);
    const legendCount = legendRow.locator("[data-count]");
    const before = (await legendCount.count()) ? Number(await legendCount.textContent()) : 0;
    expect(n).toBeGreaterThan(0);

    await pin.click();
    const popup = page.locator(".leaflet-popup");
    await expect(popup).toContainText(company!.name);
    await popup.locator('select[name="adviser_id"]').selectOption(adviserId);
    await Promise.all([
      page.waitForURL((u) => u.searchParams.has("ok") || u.searchParams.has("error")),
      popup.getByRole("button", { name: "Assign to all unassigned here" }).click(),
    ]);
    expect(new URL(page.url()).searchParams.get("error")).toBeNull();

    const { data: after } = await db.from("placement").select("adviser_id").eq("placement_id", DEMO.gian).single();
    expect(after!.adviser_id).toBe(adviserId);
    await expect(legendCount).toHaveText(String(before + unassignedHere));
    // The pin takes the adviser's legend color.
    const swatch = await legendRow.locator("span[aria-hidden]").evaluate((e) => getComputedStyle(e).backgroundColor);
    const badge = await (await reveal(page, company!.name)).locator("span").first().evaluate((e) => getComputedStyle(e).backgroundColor);
    expect(badge).toBe(swatch);
  }
});

test("adviser sees only their advisees' companies, with visit marks", async ({ page }) => {
  const adviserId = await demoAdviserId();
  const rows = await placements({ adviserId });
  const located = await locatedCompanyIds([...new Set(rows.map((r) => r.hte_id as string).filter(Boolean))]);
  const { data: reports } = await db.from("progress_report").select("placement_id").eq("adviser_id", adviserId);
  const visited = new Set((reports ?? []).map((r) => r.placement_id as string));
  const { data: names } = located.size ? await db.from("hte_company").select("hte_id, name").in("hte_id", [...located]) : { data: [] };

  await signIn(page, "adviser");
  await page.goto("/faculty/visits");
  await expect(page.getByRole("button", { name: "My visits" })).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => companiesShown(page)).toBe(located.size);
  for (const c of names ?? []) {
    const here = rows.filter((r) => r.hte_id === c.hte_id);
    const done = here.filter((r) => visited.has(r.placement_id as string)).length;
    const state = done === here.length ? "visited" : done > 0 ? "partly" : "not_visited";
    await expect((await reveal(page, c.name)).locator("[data-visit]")).toHaveAttribute("data-visit", state);
  }
});

test("student sees active-MOA companies and a popup on tap", async ({ page }) => {
  const expected = await activeMoaLocatedCount();
  await signIn(page, "student");
  await page.goto("/student/companies");
  await page.waitForLoadState("networkidle"); // the map has fitted its companies
  await expect.poll(() => companiesShown(page)).toBe(expected);
  test.skip(expected === 0, "no active-MOA company has a location");
  const first = pins(page).first();
  const name = (await first.getAttribute("title"))!;
  await first.click();
  await expect(page.locator(".leaflet-popup")).toContainText(name);
  await expect(page.locator(".leaflet-popup")).toContainText(/Agreement active/);
});

test("plain map toggle", async ({ page }) => {
  const expected = await activeMoaLocatedCount();
  await signIn(page, "coordinator");
  await page.goto("/coordinator/faculty");
  await page.getByRole("button", { name: "Plain map" }).click();
  await expect(page.getByRole("button", { name: "Plain map" })).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => companiesShown(page)).toBe(expected);
  await expect(page.locator('[data-testid="map-legend"]')).toHaveCount(0);
  // Review I-2: a company in both views gets the plain title (no student count) after the toggle.
  for (const t of await pins(page).evaluateAll((els) => els.map((e) => e.getAttribute("title")))) expect(t).not.toMatch(/students?$/);
});

// MAP-7 for the adviser (package 8 part 2, 2026-12-07): the same toggle on the Visits page.
test("plain map toggle (adviser)", async ({ page }) => {
  const expected = await activeMoaLocatedCount();
  await signIn(page, "adviser");
  await page.goto("/faculty/visits");
  await page.getByRole("button", { name: "Plain map" }).click();
  await expect(page.getByRole("button", { name: "Plain map" })).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => companiesShown(page)).toBe(expected);
  for (const t of await pins(page).evaluateAll((els) => els.map((e) => e.getAttribute("title")))) expect(t).not.toMatch(/students?$/);
});

test("no CSP errors and no sideways scroll at phone width", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.setViewportSize({ width: 375, height: 812 });
  for (const [role, path] of [
    ["coordinator", "/coordinator/faculty"],
    ["adviser", "/faculty/visits"],
    ["student", "/student/companies"],
  ] as const) {
    await page.context().clearCookies();
    await signIn(page, role);
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const sideways = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(sideways, `${path} scrolls sideways at 375 px`).toBe(false);
  }
  expect(errors.filter((e) => e.includes("Content Security Policy"))).toEqual([]);
});
