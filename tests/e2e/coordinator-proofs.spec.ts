// Package 8 part 2, the coordinator's proofs from system-definition 4.7 (2026-12-07):
// DUR-2 section rename, PRE-4 orientation tick, PRE-9 / DUR-20 forms Send (checklist form and adviser
// form), POST-9 HTE feedback and honoraria reports, POST-7 SIP print. Signs in as the BSIT coordinator
// and uses the demo student Gian. Synthetic names and notes start with E2E-CP-; afterAll deletes the
// section, adviser forms, announcements and notifications this run made, and leaves Gian's orientation
// tick as it found it (audit_log rows stay: it refuses deletes).
import { expect, test, type Page } from "@playwright/test";
import { ACCOUNTS, DEMO, db, expectSaved, signIn, submit } from "./helpers";

const RUN = `E2E-CP-${Date.now().toString(36).toUpperCase()}`;
const SECTION = `${RUN}-S`;
const ORIENTATION = "Practicum orientation attended";
const INTENT_FORM = "Practicum Intent Form";
const ids: Record<string, string> = {};
let orientationWasTicked = false;

test.describe.configure({ mode: "serial" });

async function userId(email: string) {
  const { data } = await db
    .from("users")
    .select("user_id")
    .eq("email", email)
    .single();
  return data!.user_id as string;
}

async function coordinatorProgram() {
  const { data } = await db
    .from("practicum_coordinator")
    .select("program_id")
    .eq("user_id", await userId(ACCOUNTS.coordinator))
    .single();
  return data!.program_id as string;
}

async function gian() {
  const { data: p } = await db
    .from("placement")
    .select("student_id, term_id, hte_id")
    .eq("placement_id", DEMO.gian)
    .single();
  const { data: s } = await db
    .from("student")
    .select("user_id, program_id")
    .eq("student_id", p!.student_id)
    .single();
  const { data: u } = await db
    .from("users")
    .select("name")
    .eq("user_id", s!.user_id)
    .single();
  const { data: c } = await db
    .from("hte_company")
    .select("name")
    .eq("hte_id", p!.hte_id)
    .single();
  return {
    userId: s!.user_id as string,
    name: u!.name as string,
    termId: p!.term_id as string,
    company: c!.name as string,
  };
}

async function orientationTicked() {
  const { data } = await db
    .from("student_stage_submission")
    .select("submission_id")
    .eq("placement_id", DEMO.gian)
    .eq("stage_id", ids.orientation);
  return (data ?? []).length > 0;
}

test.beforeAll(async () => {
  const g = await gian();
  const program = await coordinatorProgram();
  const { data: stages } = await db
    .from("pre_deployment_stage")
    .select("stage_id, stage_name, template_path")
    .eq("active", true)
    .in("stage_name", [ORIENTATION, INTENT_FORM]);
  ids.orientation = stages!.find((s) => s.stage_name === ORIENTATION)!.stage_id;
  const intent = stages!.find(
    (s) => s.stage_name === INTENT_FORM && s.template_path,
  );
  if (!intent)
    throw new Error(
      "Need the Practicum Intent Form checklist item with a blank form in the demo data.",
    );
  ids.intent = intent.stage_id;
  orientationWasTicked = await orientationTicked();

  const { data: section, error } = await db
    .from("section")
    .insert({ program_id: program, term_id: g.termId, name: SECTION })
    .select("section_id")
    .single();
  expect(error).toBeNull();
  ids.section = section!.section_id;

  // Adviser forms as the admin's upload leaves them (the file itself is not opened here; DUR-20 covers the download).
  const { data: other } = await db
    .from("program")
    .select("program_id")
    .neq("program_id", program)
    .limit(1)
    .single();
  const forms = [
    { key: "mine", program_id: program, name: `${RUN} visit form` },
    {
      key: "other",
      program_id: other!.program_id,
      name: `${RUN} other program form`,
    },
  ];
  for (const f of forms) {
    const { data, error: e } = await db
      .from("adviser_form")
      .insert({
        program_id: f.program_id,
        name: f.name,
        file_path: `e2e/${RUN}-${f.key}.pdf`,
        file_hmac: "e2e",
        file_name: `${f.key}.pdf`,
        file_mime: "application/pdf",
      })
      .select("form_id")
      .single();
    expect(e).toBeNull();
    ids[`form_${f.key}`] = data!.form_id;
  }
});

test.afterAll(async () => {
  await db.from("section").delete().like("name", `${RUN}%`);
  await db.from("adviser_form").delete().like("name", `${RUN}%`);
  await db
    .from("notification")
    .delete()
    .or(`title.like.%${RUN}%,body.like.%${RUN}%`);
  await db
    .from("announcement")
    .delete()
    .or(`title.like.%${RUN}%,body.like.%${RUN}%`);
  // Put Gian's orientation tick back the way it was if a test stopped halfway.
  const ticked = await orientationTicked();
  if (orientationWasTicked && !ticked) {
    await db
      .from("student_stage_submission")
      .insert({
        placement_id: DEMO.gian,
        stage_id: ids.orientation,
        version: 1,
        status: "approved",
        reviewed_at: new Date().toISOString(),
      });
  } else if (!orientationWasTicked && ticked) {
    await db
      .from("student_stage_submission")
      .delete()
      .eq("placement_id", DEMO.gian)
      .eq("stage_id", ids.orientation);
  }
});

test.beforeEach(async ({ page }) => {
  page.on("dialog", (d) => d.accept());
  await signIn(page, "coordinator");
});

test("DUR-2: the coordinator renames a section, and a taken name is refused", async ({
  page,
}) => {
  const renameForm = (name: string) =>
    page
      .locator("form")
      .filter({ has: page.getByLabel(`New name for ${name}`) });
  await page.goto("/coordinator/sections");
  await renameForm(SECTION)
    .getByLabel(`New name for ${SECTION}`)
    .fill(`${SECTION}2`);
  const renamed = await submit(
    page,
    renameForm(SECTION).getByRole("button", { name: "Rename" }),
  );
  await expectSaved(renamed);
  expect(renamed.ok).toBe(`${SECTION} renamed to ${SECTION}2.`);
  expect(
    (
      await db
        .from("section")
        .select("name")
        .eq("section_id", ids.section)
        .single()
    ).data!.name,
  ).toBe(`${SECTION}2`);

  // Another section of the program this term already has the name, in another case.
  await renameForm(`${SECTION}2`)
    .getByLabel(`New name for ${SECTION}2`)
    .fill("bsit-4a");
  const refused = await submit(
    page,
    renameForm(`${SECTION}2`).getByRole("button", { name: "Rename" }),
  );
  expect(refused.error).toBe("bsit-4a already exists this term.");
  expect(
    (
      await db
        .from("section")
        .select("name")
        .eq("section_id", ids.section)
        .single()
    ).data!.name,
  ).toBe(`${SECTION}2`);
});

test("PRE-4: the coordinator ticks and unticks 'orientation attended' on a student", async ({
  page,
}) => {
  // Gian's demo record may already have it ticked: run the pair in the order that ends where it started.
  const order = orientationWasTicked
    ? ["Mark as not done", "Mark as done"]
    : ["Mark as done", "Mark as not done"];
  for (const action of order) {
    await page.goto(`/coordinator/students/${DEMO.gian}`);
    const r = await submit(
      page,
      page.getByRole("button", { name: `${action}: ${ORIENTATION}` }),
    );
    await expectSaved(r);
    expect(r.ok).toBe("Step updated.");
    const ticked = action === "Mark as done";
    expect(await orientationTicked()).toBe(ticked);
    await expect(
      page.getByRole("button", {
        name: `${ticked ? "Mark as not done" : "Mark as done"}: ${ORIENTATION}`,
      }),
    ).toHaveAttribute("aria-pressed", String(ticked));
  }
  expect(await orientationTicked()).toBe(orientationWasTicked);
});

test("PRE-9: the coordinator sends a checklist form to the interns; the student gets the download link", async ({
  page,
  browser,
}) => {
  const g = await gian();
  await page.goto("/coordinator/checklist");
  const item = page
    .locator("li")
    .filter({
      has: page.getByRole("heading", {
        name: new RegExp(`(^| · )${INTENT_FORM}$`),
      }),
    });
  await item.locator("summary").filter({ hasText: "Send" }).click();
  await item.locator("[name=target]").selectOption("students");
  await item.locator("[name=note]").fill(`${RUN} submit by Friday`);
  const sent = await submit(
    page,
    item.getByRole("button", { name: "Send form" }),
  );
  await expectSaved(sent);
  expect(sent.ok).toMatch(
    new RegExp(
      `^Sent "(.+ · )?${INTENT_FORM}" to \\d+ (person|people) \\(my student interns\\)\\.$`,
    ),
  );

  const { data: ann } = await db
    .from("announcement")
    .select("title, audience, recipients")
    .eq("body", `${RUN} submit by Friday`)
    .single();
  expect(ann!.title).toMatch(new RegExp(`^Form: (.+ · )?${INTENT_FORM}$`));
  expect(ann!.audience).toBe("form:students");
  expect(ann!.recipients).toContain(g.userId);
  const { data: note } = await db
    .from("notification")
    .select("link")
    .eq("user_id", g.userId)
    .eq("body", `${RUN} submit by Friday`)
    .single();
  expect(note!.link).toBe(`/api/templates/${ids.intent}`);

  // The student opens the link and gets the blank form.
  const ctx = await browser.newContext();
  const student = await ctx.newPage();
  await signIn(student, "student");
  expect((await student.request.get(note!.link as string)).status()).toBe(200);
  await ctx.close();
});

test("DUR-20: the coordinator sends an adviser form to the program's advisers, not another program's form", async ({
  page,
}) => {
  const ramon = await userId(ACCOUNTS.adviser);
  await page.goto("/coordinator/checklist");
  await expect(
    page.getByRole("heading", { name: `${RUN} other program form` }),
  ).toHaveCount(0);
  const item = page
    .locator("li")
    .filter({ has: page.getByRole("heading", { name: `${RUN} visit form` }) });
  await item.locator("summary").filter({ hasText: "Send" }).click();
  await item.locator("[name=note]").fill(`${RUN} fill in after each visit`);
  const sent = await submit(
    page,
    item.getByRole("button", { name: "Send to advisers" }),
  );
  await expectSaved(sent);
  expect(sent.ok).toMatch(
    new RegExp(`^Sent "${RUN} visit form" to \\d+ advisers?\\.$`),
  );
  const { data: ann } = await db
    .from("announcement")
    .select("audience, recipients")
    .eq("title", `Form: ${RUN} visit form`)
    .single();
  expect(ann!.audience).toBe("form:advisers");
  expect(ann!.recipients).toContain(ramon);
  const { data: note } = await db
    .from("notification")
    .select("link")
    .eq("user_id", ramon)
    .eq("title", `Form: ${RUN} visit form`)
    .single();
  expect(note!.link).toBe(`/api/adviser-forms/${ids.form_mine}`);

  // A forged form id from another program is refused, and nothing is sent.
  await page.goto("/coordinator/checklist");
  const again = page
    .locator("li")
    .filter({ has: page.getByRole("heading", { name: `${RUN} visit form` }) });
  await again.locator("summary").filter({ hasText: "Send" }).click();
  await again
    .locator("[name=form_id]")
    .evaluate(
      (el, id) => ((el as HTMLInputElement).value = id),
      ids.form_other,
    );
  const refused = await submit(
    page,
    again.getByRole("button", { name: "Send to advisers" }),
  );
  expect(refused.error).toBe("That form belongs to another program.");
  expect(
    (
      await db
        .from("announcement")
        .select("announcement_id")
        .eq("title", `Form: ${RUN} other program form`)
    ).data,
  ).toHaveLength(0);
});

/** The report or SIP table must fit a landscape A4 page when printed (about 1000 CSS px). */
async function expectFitsPrint(page: Page, region: string) {
  await page.emulateMedia({ media: "print" });
  const overflow = await page
    .getByRole("region", { name: region })
    .evaluate((r) => r.scrollWidth - r.clientWidth);
  expect(
    overflow,
    `${region} wider than the page when printed`,
  ).toBeLessThanOrEqual(0);
  await expect(page.locator("header").first()).toBeHidden();
  await expect(page.locator("aside").first()).toBeHidden();
  await expect(page.getByRole("button", { name: "Print" })).toBeHidden();
  await page.emulateMedia({ media: "screen" });
}

test.describe("reports print and download", () => {
  test.use({ viewport: { width: 1000, height: 700 } });

  test("POST-9: Feedback on HTE lists Gian's company, filters by MOA, downloads and prints", async ({
    page,
  }) => {
    const g = await gian();
    const rowOf = (p: Page) =>
      p
        .getByRole("region", { name: "Report table" })
        .getByRole("row")
        .filter({ hasText: g.company });
    await page.goto(`/coordinator/reports?r=feedback&term=${g.termId}`);
    await expect(rowOf(page)).toHaveCount(1);
    await expectFitsPrint(page, "Report table");

    // The MOA filter puts the company in exactly one of its two lists.
    let found = 0;
    for (const moa of ["with", "without"]) {
      await page.goto(
        `/coordinator/reports?r=feedback&term=${g.termId}&moa=${moa}`,
      );
      found += await rowOf(page).count();
    }
    expect(found).toBe(1);

    const csv = await page.request.get(
      `/api/export/report?r=feedback&term=${g.termId}`,
    );
    expect(csv.status()).toBe(200);
    expect(csv.headers()["content-type"]).toContain("text/csv");
    const text = await csv.text();
    expect(text).toContain("Student host rating");
    expect(text).toContain(g.company);
  });

  test("POST-9: the honoraria visit list shows Gian under the adviser and company, downloads and prints", async ({
    page,
  }) => {
    const g = await gian();
    await page.goto(`/coordinator/reports?r=honoraria&term=${g.termId}`);
    const row = page
      .getByRole("region", { name: "Report table" })
      .getByRole("row")
      .filter({ hasText: g.name });
    await expect(row).toHaveCount(1);
    await expect(row).toContainText(g.company);
    await expect(row).toContainText(/\d+ of \d+/);
    await expect(row).toContainText(/Visited|Not visited|Partly visited/);
    await expectFitsPrint(page, "Report table");

    const csv = await page.request.get(
      `/api/export/report?r=honoraria&term=${g.termId}`,
    );
    expect(csv.status()).toBe(200);
    const text = await csv.text();
    expect(text).toContain("Students visited");
    expect(text).toContain(g.name);
  });

  test("POST-7: the SIP report lists Gian and fits the printed page", async ({
    page,
  }) => {
    const g = await gian();
    await page.goto(`/coordinator/export?term=${g.termId}`);
    await expect(
      page
        .getByRole("region", { name: "SIP report table" })
        .getByRole("row")
        .filter({ hasText: g.name }),
    ).toHaveCount(1);
    await expectFitsPrint(page, "SIP report table");
    // F9 (2026-12-08): printed, words were split mid-word ("Deploye/d", "Stude/nt no."). On a landscape
    // A4 width (about 1000 CSS px), no word may be wider than its cell, so none gets broken.
    await page.setViewportSize({ width: 1000, height: 700 });
    await page.emulateMedia({ media: "print" });
    const split = await page.getByRole("region", { name: "SIP report table" }).evaluate((r) => {
      const ctx = document.createElement("canvas").getContext("2d")!;
      const out: string[] = [];
      for (const c of r.querySelectorAll<HTMLElement>("th, td")) {
        const cs = getComputedStyle(c);
        ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const inner = c.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        // A line may wrap after a hyphen ("Pre-" / "practicum"); only a cut inside a word counts.
        for (const w of (c.textContent ?? "").split(/\s+|(?<=-)/).filter(Boolean)) {
          if (ctx.measureText(w).width > inner + 0.5) out.push(w);
        }
      }
      return [...new Set(out)];
    });
    expect(split, "words split inside a printed SIP cell").toEqual([]);
    const overflow = await page.getByRole("region", { name: "SIP report table" }).evaluate((r) => r.scrollWidth - r.clientWidth);
    expect(overflow, "SIP table wider than a 1000 px printed page").toBeLessThanOrEqual(0);
    await page.emulateMedia({ media: "screen" });
  });
});
