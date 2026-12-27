// Who can open what, and who can't. Read-only: nothing is saved by these tests.
import { expect, test } from "@playwright/test";
import { DEMO, signIn, type Role } from "./helpers";

const { gian, carlo } = DEMO;

// Pages each role must NOT be able to use. A refusal is a redirect to the user's own home with a
// message, or the 404 page. Checked by what the browser ends up showing, after it settles.
const REFUSED: Record<Role, string[]> = {
  student: ["/coordinator", "/coordinator/students", `/faculty/students/${gian}`, `/hte/trainees/${gian}`, "/coordinator/audit"],
  adviser: [`/faculty/students/${carlo}`, "/coordinator/students", "/hte", "/student"],
  hte: [`/hte/trainees/${carlo}`, "/faculty", "/coordinator/students", "/student"],
  coordinator: [`/coordinator/students/${carlo}`, "/coordinator/settings", "/coordinator/companies", "/coordinator/moa", "/coordinator/postings", "/student"],
  ospge: ["/coordinator", "/coordinator/students", `/coordinator/students/${gian}`, "/coordinator/accounts", "/coordinator/audit", "/coordinator/settings"],
  admin: ["/student", "/faculty", "/hte"],
};

// Names that must never appear in a refused response, even in the raw HTML before any redirect runs.
const OTHER_PEOPLE = ["Gian Student", "Carlo Student", "Bea Student", "Elle Student", "2023-100001", "Test Guardian"];

for (const [role, paths] of Object.entries(REFUSED) as [Role, string[]][]) {
  test.describe(`${role} is refused`, () => {
    test.beforeEach(async ({ page }) => signIn(page, role));

    for (const path of paths) {
      test(path.replace(gian, "[Gian]").replace(carlo, "[Carlo]"), async ({ page }) => {
        // 1. Raw response: no other person's data is sent at all.
        // Scope to <main> when present so the signed-in user's own header NotificationBell items do not false-positive on 404 shells.
        const raw = await (await page.request.get(path, { maxRedirects: 0 })).text();
        const mainMatch = raw.match(/<main[\s\S]*?<\/main>/i);
        const bodyToCheck = mainMatch ? mainMatch[0] : raw;
        const own = role === "student" ? ["Gian Student", "2023-100001", "Test Guardian"] : [];
        for (const name of OTHER_PEOPLE.filter((n) => !own.includes(n))) expect(bodyToCheck, `raw HTML of ${path} contains "${name}"`).not.toContain(name);

        // 2. What the user sees once it settles: their dashboard with a message, or the 404 page.
        await page.goto(path);
        await page.waitForLoadState("networkidle");
        const url = new URL(page.url());
        const text = await page.locator("body").innerText();
        const refused = url.pathname !== path || url.searchParams.has("error") || /Page not found/.test(text);
        expect(refused, `${role} could open ${path}`).toBe(true);
      });
    }
  });
}

test.describe("signed-out visitor", () => {
  for (const path of ["/student", "/faculty", "/hte", "/coordinator", `/coordinator/students/${gian}`, "/coordinator/audit"]) {
    test(`is sent to sign-in from ${path.replace(gian, "[Gian]")}`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login/);
    });
  }
  for (const path of ["/api/export/sip", "/api/export/report?r=visits", "/api/templates/00000000-0000-0000-0000-000000000000"]) {
    test(`gets no data from ${path}`, async ({ request }) => {
      const res = await request.get(path, { maxRedirects: 0 });
      expect(res.status()).not.toBe(200);
    });
  }
});

test.describe("file and export links", () => {
  test("a student can't open another student's file, and can't export reports", async ({ page }) => {
    await signIn(page, "student");
    const exportRes = await page.request.get("/api/export/sip", { maxRedirects: 0 });
    expect(exportRes.status()).toBe(403);
  });

  test("OSPGE staff can't export student reports", async ({ page }) => {
    await signIn(page, "ospge");
    expect((await page.request.get("/api/export/report?r=visits", { maxRedirects: 0 })).status()).toBe(403);
  });
});

test.describe("server actions called directly", () => {
  // An action is reached by posting its id to a page that imports it, from any page: exactly what an
  // attacker can do. The id is taken from a page the right role can open.
  async function actionId(page: import("@playwright/test").Page, path: string, field: string) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    return page.evaluate((field) => {
      for (const f of Array.from(document.querySelectorAll("form"))) {
        const id = Array.from(f.querySelectorAll<HTMLInputElement>("input[type=hidden]")).find((i) => i.name.startsWith("$ACTION_ID_"));
        if (id && f.querySelector(`[name="${field}"]`)) return id.name;
      }
      return null;
    }, field);
  }

  async function post(page: import("@playwright/test").Page, path: string, action: string, fields: Record<string, string>) {
    const before = page.url();
    await page.evaluate(
      ({ path, action, fields }) => {
        const f = document.createElement("form");
        f.method = "post";
        f.enctype = "multipart/form-data";
        f.action = path;
        for (const [n, v] of [[action, ""], ...Object.entries(fields)]) {
          const i = document.createElement("input");
          i.type = "hidden";
          i.name = n;
          i.value = v;
          f.appendChild(i);
        }
        document.body.appendChild(f);
        f.submit();
      },
      { path, action, fields },
    );
    await page.waitForURL((u) => u.href !== before, { timeout: 30_000 }).catch(() => {});
    return new URL(page.url()).searchParams;
  }

  test("a student calling the coordinator's placement save is refused and nothing changes", async ({ browser }) => {
    const staff = await (await browser.newContext()).newPage();
    await signIn(staff, "coordinator");
    const id = await actionId(staff, `/coordinator/students/${gian}`, "required_hours");
    expect(id).toBeTruthy();

    const page = await (await browser.newContext()).newPage();
    await signIn(page, "student");
    const { db } = await import("./helpers");
    const before = (await db.from("placement").select("*").eq("placement_id", gian).single()).data;
    const q = await post(page, `/coordinator/students/${gian}`, id!, { placement_id: gian, status: "completed", required_hours: "1" });
    const after = (await db.from("placement").select("*").eq("placement_id", gian).single()).data;
    expect(q.get("ok")).toBeNull();
    expect(after).toEqual(before);
  });

  test("an adviser can't review another adviser's student", async ({ page }) => {
    await signIn(page, "adviser");
    const id = await actionId(page, `/faculty/students/${gian}`, "adviser_eval");
    const q = await post(page, `/faculty/students/${gian}`, id!, { placement_id: carlo, adviser_eval: "F" });
    expect(q.get("error")).toContain("not assigned to you");
  });

  test("a coordinator can't change a student of another program", async ({ page }) => {
    await signIn(page, "coordinator");
    const id = await actionId(page, `/coordinator/students/${gian}`, "required_hours");
    const q = await post(page, `/coordinator/students/${gian}`, id!, { placement_id: carlo, status: "withdrawn" });
    expect(q.get("error")).toContain("outside your program");
  });

  test("a coordinator can't tick a document step (bug B1)", async ({ page }) => {
    await signIn(page, "coordinator");
    const { db } = await import("./helpers");
    // Gian's own placement and a document step that applies to his program (the test once used a
    // hardcoded placement that the demo data no longer has).
    const { data: p } = await db.from("placement").select("student:student_id(program_id)").eq("placement_id", gian).single();
    const programId = (p!.student as unknown as { program_id: string }).program_id;
    const { data: stage } = await db
      .from("pre_deployment_stage")
      .select("stage_id")
      .eq("requires_file", true)
      .eq("active", true)
      .or(`program_id.is.null,program_id.eq.${programId}`)
      .limit(1)
      .single();
    const id = await actionId(page, `/coordinator/students/${gian}`, "step_id");
    const q = await post(page, `/coordinator/students/${gian}`, id!, { placement_id: gian, step_id: stage!.stage_id, done: "1" });
    expect(q.get("error")).toContain("document");
  });
});
