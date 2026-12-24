// Automatic sweep: step 2 (machine check) of a walk (docs/walkthrough/METHOD.md and PROJECT.md, PLT-4).
// Read only: it opens every menu page of a role at laptop and phone width, saves a screenshot and the page
// text (like tour.spec.ts) and lists mechanical problems in tour-shots/<role>/sweep.json for /ux-review.
// It never fails on a finding: every finding is for review, some are false alarms.
// Skipped unless SWEEP=1. Run against a local build (Claude signs in to demo accounts there itself):
//   $env:SWEEP="1"; $env:SWEEP_ROLES="coordinator"; npx playwright test tests/e2e/sweep.spec.ts
import { test, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { signIn, DEMO, type Role } from "./helpers";

const COORDINATOR = [
  "/coordinator", "/coordinator/students", "/coordinator/sections", `/coordinator/students/${DEMO.gian}`, "/coordinator/endorsements",
  "/coordinator/requirements", "/coordinator/grades", "/coordinator/faculty", "/coordinator/partners", "/coordinator/export",
  "/coordinator/reports", "/coordinator/accounts", "/coordinator/checklist", "/coordinator/audit", "/profile", "/faq",
];
const PAGES: Record<Role, string[]> = {
  student: ["/student", "/student/requirements", "/student/reports", "/student/endorsements", "/student/companies", "/student/assessment", "/student/evaluation", "/student/profile", "/faq"],
  adviser: ["/faculty", `/faculty/students/${DEMO.gian}`, "/faculty/visits", "/faculty/announcements", "/faculty/forms", "/profile", "/faq"],
  hte: ["/hte", `/hte/trainees/${DEMO.gian}`, "/hte/announcements", "/profile", "/faq"],
  coordinator: COORDINATOR,
  ospge: ["/coordinator/moa", "/coordinator/companies", "/coordinator/companies/ratings", "/coordinator/postings", "/profile", "/faq"],
  admin: ["/coordinator", "/coordinator/settings", "/profile", "/faq"],
};

const VIEWPORTS = [
  { name: "laptop", width: 1366, height: 768 },
  { name: "phone", width: 390, height: 844 },
];

// Words that must not be on screen any more (each was a finding in an earlier walk).
const OLD_WORDS: Record<string, string[]> = {
  all: ["CCIS Practicum", "Information System"],
  student: ["Weekly Reports", "Dashboard"],
};
// Red (the brand colour) is for danger, Cancel, errors and Log out only (CLAUDE.md section 16).
const RED_OK = /cancel|delete|remove|withdraw|reject|decline|return|log ?out|sign ?out|revoke|close|deactivate|disable|error|not |overdue|late|required|\*/i;

type Finding = { page: string; width: string; check: string; detail: string };
const roles = (process.env.SWEEP_ROLES ?? "coordinator").split(",").map((r) => r.trim()) as Role[];
// SWEEP_PAGES: only these paths (one function's pages, for /walk step 2). Unset or empty: every page of the role.
// Set but naming no page (e.g. " , "): the run is skipped, so it never reports a clean sweep of nothing.
const PAGES_ENV = process.env.SWEEP_PAGES ?? "";
const ONLY = PAGES_ENV.trim() ? PAGES_ENV.split(",").map((p) => p.trim()).filter(Boolean) : undefined;
const ONLY_EMPTY = ONLY !== undefined && ONLY.length === 0;
const OUT = path.join(process.cwd(), "tour-shots");
const slug = (p: string) => p.replace(/^\//, "").replace(/[^a-z0-9]+/gi, "-").replace(/-$/, "") || "home";

/** The app scrolls inside its own panel, so a full-page shot shows one screen: grow the window to the content first. */
async function fullShot(page: Page, file: string, vp: { width: number; height: number }) {
  const tall = await page.evaluate(() => Math.max(document.documentElement.scrollHeight, ...[...document.querySelectorAll("*")].filter((e) => /(auto|scroll)/.test(getComputedStyle(e).overflowY)).map((e) => e.scrollHeight + e.getBoundingClientRect().top)));
  await page.setViewportSize({ width: vp.width, height: Math.min(Math.max(vp.height, Math.ceil(tall)), 12000) });
  await page.waitForTimeout(300);
  await page.screenshot({ path: file, fullPage: true });
  await page.setViewportSize(vp);
}

/** The page-side checks: everything that needs the laid-out page. */
async function inspect(page: Page, role: Role) {
  return page.evaluate(({ oldWords, redOk }) => {
    const out: { check: string; detail: string }[] = [];
    const visible = (e: Element) => {
      const r = e.getBoundingClientRect();
      const s = getComputedStyle(e);
      // Content of a closed <details> still has boxes in Chrome; it is not on screen.
      const folded = e.closest("details:not([open])") && !e.closest("summary");
      return !folded && r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none";
    };
    const text = (e: Element) => (e.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
    const inScroller = (e: Element) => {
      for (let p = e.parentElement; p; p = p.parentElement) {
        const o = getComputedStyle(p).overflowX;
        // Only a panel that really scrolls sideways (a wide table); a menu that scrolls up and down still counts.
        if ((o === "auto" || o === "scroll") && p.scrollWidth > p.clientWidth + 1) return true;
      }
      return false;
    };

    // 1. Sideways scroll.
    const side = document.documentElement.scrollWidth - document.documentElement.clientWidth;
    if (side > 1) out.push({ check: "sideways-scroll", detail: `${side}px wider than the screen` });

    // 2. Cut text: a label whose text is wider than its box.
    // Also any element shortened with an ellipsis (the side menu's labels are spans with "truncate").
    const labels = [...document.querySelectorAll("a, button, h1, h2, h3, h4, label, th, dt, dd, [role=tab], span, p, div")]
      .filter((e) => visible(e) && (e.matches("a, button, h1, h2, h3, h4, label, th, dt, dd, [role=tab]") || getComputedStyle(e).textOverflow === "ellipsis"));
    for (const e of labels) {
      if (!text(e) || inScroller(e)) continue;
      if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0) out.push({ check: "cut-text", detail: `${e.tagName.toLowerCase()} "${text(e)}" (${e.scrollWidth} > ${e.clientWidth}px)` });
    }

    // 3. Overlap: two short text pieces in the main area drawn on top of each other.
    const main = document.querySelector("main") ?? document.body;
    const leaves = [...main.querySelectorAll("h1, h2, h3, p, dt, dd, span, a, button, label")]
      .filter((e) => visible(e) && text(e) && e.children.length === 0 && getComputedStyle(e).position !== "absolute")
      .slice(0, 400);
    // One box per line of text, so a name that wraps is not read as one big box.
    const boxes = leaves.flatMap((e) => [...e.getClientRects()].map((r) => ({ e, r })));
    let overlaps = 0;
    for (let i = 0; i < boxes.length && overlaps < 10; i++) {
      for (let j = i + 1; j < boxes.length && overlaps < 10; j++) {
        const a = boxes[i], b = boxes[j];
        if (a.e === b.e || a.e.contains(b.e) || b.e.contains(a.e)) continue;
        const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
        const h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
        if (w > 4 && h > 4) {
          overlaps++;
          out.push({ check: "overlap", detail: `"${text(a.e)}" over "${text(b.e)}"` });
        }
      }
    }

    // 6. Two links to the same place in one card or section.
    for (const box of main.querySelectorAll("section, article, [class*='rounded']")) {
      const seen = new Map<string, string>();
      for (const a of box.querySelectorAll(":scope a[href]")) {
        if (!visible(a)) continue;
        const href = a.getAttribute("href")!;
        // A table row or list item linking its name and an "Open" to the same page is normal.
        if (href.startsWith("#") || a.closest("tr, li")) continue;
        if (seen.has(href) && seen.get(href) !== text(a)) out.push({ check: "same-target", detail: `"${seen.get(href)}" and "${text(a)}" both go to ${href}` });
        else seen.set(href, text(a));
      }
    }

    // 7. Old words on screen.
    const body = document.body.innerText;
    for (const w of oldWords) if (body.includes(w)) out.push({ check: "old-word", detail: `"${w}" is on the page` });
    if (document.title.includes("CCIS")) out.push({ check: "old-word", detail: `tab title "${document.title}"` });

    // 8. Red used outside danger.
    for (const e of [...document.querySelectorAll("a, button")].filter(visible)) {
      const cls = String((e as HTMLElement).className);
      if (/\b(bg-brand|text-brand|border-brand)\b(?!-soft)/.test(cls) && !new RegExp(redOk, "i").test(text(e)) && !e.closest("header img, [aria-label*='logo' i]")) {
        out.push({ check: "red-action", detail: `${e.tagName.toLowerCase()} "${text(e)}" is red` });
      }
    }

    // Internal links to check from the test side.
    const links = [...new Set([...document.querySelectorAll("a[href^='/']")].map((a) => a.getAttribute("href")!.split("#")[0]))]
      .filter((h) => !h.startsWith("/api/") && !/logout|signout/.test(h));
    return { found: out, links };
  }, { oldWords: [...OLD_WORDS.all, ...(OLD_WORDS[role] ?? [])], redOk: RED_OK.source });
}

for (const role of roles) {
  test(`sweep ${role}`, async ({ page }) => {
    test.skip(!process.env.SWEEP, "Set SWEEP=1 to run the sweep.");
    test.skip(ONLY_EMPTY, "SWEEP_PAGES matched no page.");
    test.setTimeout(900_000);
    const findings: Finding[] = [];
    const checkedLinks = new Map<string, string>();

    // The pages: every link in the role's own menu (so no page is forgotten), plus the extra pages listed above.
    let pages: string[] = PAGES[role] ?? [];

    for (const vp of VIEWPORTS) {
      const dir = path.join(OUT, role, vp.name);
      fs.mkdirSync(dir, { recursive: true });
      await page.setViewportSize({ width: vp.width, height: vp.height });
      if (vp === VIEWPORTS[0] && ONLY) {
        await signIn(page, role);
        pages = ONLY;
      } else if (vp === VIEWPORTS[0]) {
        await signIn(page, role);
        const menu = await page.locator("aside a[href^='/'], nav a[href^='/']").evaluateAll((as) => as.map((a) => a.getAttribute("href")!));
        pages = [...new Set([...menu.filter((h) => !/logout|signout|^\/api\//.test(h)), ...pages])];
      }

      for (const p of pages) {
        // 4. Console errors and failed requests while the page loads.
        const errors: string[] = [];
        const onConsole = (m: { type(): string; text(): string }) => { if (m.type() === "error") errors.push(m.text().slice(0, 120)); };
        const onResponse = (r: { status(): number; url(): string }) => { if (r.status() >= 400 && r.url().startsWith(new URL(page.url() || "http://localhost").origin)) errors.push(`${r.status()} ${r.url()}`); };
        page.on("console", onConsole);
        page.on("response", onResponse);
        const res = await page.goto(p);
        await page.waitForLoadState("networkidle");
        await page.waitForTimeout(800);
        page.off("console", onConsole);
        page.off("response", onResponse);
        if (!res || res.status() >= 400) findings.push({ page: p, width: vp.name, check: "page-error", detail: `status ${res?.status()}` });
        for (const e of errors) findings.push({ page: p, width: vp.name, check: "console", detail: e });

        await fullShot(page, path.join(dir, `${slug(p)}.png`), vp);
        const pageText = await page.locator("main").first().innerText().catch(() => page.locator("body").innerText());
        fs.writeFileSync(path.join(dir, `${slug(p)}.txt`), `${page.url()}\n\n${pageText}`);

        const { found, links } = await inspect(page, role);
        for (const f of found) findings.push({ page: p, width: vp.name, ...f });

        // 5. Every internal link opens for this role (once per link, laptop only).
        if (vp === VIEWPORTS[0]) {
          for (const href of links) {
            if (checkedLinks.has(href)) continue;
            const r = await page.request.get(href, { maxRedirects: 5 });
            const landed = new URL(r.url()).pathname;
            const bad = r.status() >= 400 ? `status ${r.status()}` : landed.startsWith("/login") ? "sends the user to sign in" : "";
            checkedLinks.set(href, bad);
            if (bad) findings.push({ page: p, width: vp.name, check: "broken-link", detail: `${href}: ${bad}` });
          }
        }
      }

      if (vp.name === "phone" && !ONLY) {
        await page.goto(PAGES[role][0]);
        const more = page.getByRole("button", { name: /more/i }).first();
        if (await more.count()) {
          await more.click();
          await page.screenshot({ path: path.join(dir, "more-menu.png"), fullPage: true });
          const { found } = await inspect(page, role);
          for (const f of found.filter((x) => x.check === "cut-text")) findings.push({ page: "More menu", width: vp.name, ...f });
        }
      }
    }

    const counts = findings.reduce<Record<string, number>>((c, f) => ((c[f.check] = (c[f.check] ?? 0) + 1), c), {});
    fs.writeFileSync(path.join(OUT, role, "sweep.json"), JSON.stringify({ role, ran: new Date().toISOString(), counts, findings }, null, 2));
    console.log(`sweep ${role}: ${findings.length} findings`, counts);
  });
}
