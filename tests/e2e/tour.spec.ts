// Screenshot tour for the UX review (PLT-4, /ux-review). Read only: it opens pages, nothing else.
// Saves a full-page screenshot and the visible text of every menu page, per role, at laptop and phone
// width, into tour-shots/ (gitignored). Skipped unless TOUR=1, so `npm run e2e` doesn't run it.
//
// aike runs it in his own terminal, so the demo password never reaches the chat or a file (PowerShell):
//   $env:TOUR="1"; $env:E2E_PASSWORD="<demo password>"; $env:E2E_BASE_URL="https://mmcl-practicum-system.vercel.app"; npx playwright test tests/e2e/tour.spec.ts; Remove-Item Env:E2E_PASSWORD
// TOUR_ROLES picks the roles (comma-separated, default "student").
import { test, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { signIn, DEMO, type Role } from "./helpers";

// The notices page is left out: opening it marks notices read.
const PAGES: Record<Role, string[]> = {
  student: ["/student", "/student/companies", "/student/assessment", "/student/endorsements", "/student/requirements", "/student/reports", "/student/evaluation", "/student/profile", "/faq"],
  adviser: ["/faculty", `/faculty/students/${DEMO.gian}`, "/faculty/visits", "/faculty/announcements", "/faculty/forms", "/profile", "/faq"],
  hte: ["/hte", `/hte/trainees/${DEMO.gian}`, "/hte/announcements", "/profile", "/faq"],
  coordinator: ["/coordinator", "/coordinator/students", `/coordinator/students/${DEMO.gian}`, "/coordinator/endorsements", "/coordinator/faculty", "/coordinator/export", "/profile", "/faq"],
  ospge: ["/coordinator/moa", "/coordinator/companies", "/coordinator/companies/ratings", "/coordinator/postings", "/profile", "/faq"],
  admin: ["/coordinator", "/coordinator/settings", "/profile", "/faq"],
};

const VIEWPORTS = [
  { name: "laptop", width: 1366, height: 768 },
  { name: "phone", width: 390, height: 844 },
];

const roles = (process.env.TOUR_ROLES ?? "student").split(",").map((r) => r.trim()) as Role[];
const OUT = path.join(process.cwd(), "tour-shots");
const slug = (p: string) => p.replace(/^\//, "").replace(/[^a-z0-9]+/gi, "-").replace(/-$/, "") || "home";

async function shoot(page: Page, dir: string, name: string) {
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(800); // the map and late layout settle
  await page.screenshot({ path: path.join(dir, `${name}.png`), fullPage: true });
  const text = await page.locator("main").first().innerText().catch(() => page.locator("body").innerText());
  fs.writeFileSync(path.join(dir, `${name}.txt`), `${page.url()}\n\n${text}`);
}

for (const role of roles) {
  for (const vp of VIEWPORTS) {
    test(`tour ${role} ${vp.name}`, async ({ page }) => {
      test.skip(!process.env.TOUR, "Set TOUR=1 to run the screenshot tour.");
      test.setTimeout(300_000);
      const dir = path.join(OUT, role, vp.name);
      fs.mkdirSync(dir, { recursive: true });
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await signIn(page, role);
      for (const p of PAGES[role] ?? []) {
        await page.goto(p);
        await shoot(page, dir, slug(p));
      }
      // The phone's "More" menu (bottom tabs), when there is one.
      if (vp.name === "phone") {
        await page.goto(PAGES[role][0]);
        const more = page.getByRole("button", { name: /more/i }).first();
        if (await more.count()) {
          await more.click();
          await shoot(page, dir, "more-menu");
        }
      }
    });
  }
}
