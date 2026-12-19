// Shared helpers for the end-to-end tests. See playwright.config.ts for how to run them.
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { expect, type Locator, type Page } from "@playwright/test";
import { DEMO_PASSWORD } from "../../scripts/demo-password.mjs";

/** Reads one value from .env.local without printing or exporting the file. */
export function envValue(name: string): string | undefined {
  if (process.env[name]) return process.env[name];
  const file = path.resolve(__dirname, "..", "..", ".env.local");
  if (!fs.existsSync(file)) return undefined;
  const line = fs.readFileSync(file, "utf8").split(/\r?\n/).find((l) => l.startsWith(`${name}=`));
  return line?.slice(name.length + 1).trim().replace(/^"|"$/g, "");
}

/** Server-side client (bypasses RLS) used only to check results and clean up synthetic data. */
export const db = createClient(envValue("NEXT_PUBLIC_SUPABASE_URL")!, (envValue("SUPABASE_SECRET_KEY") ?? envValue("SUPABASE_SERVICE_ROLE_KEY"))!, {
  auth: { persistSession: false },
});

/**
 * The demo accounts' password. Against a local build (localhost) the tests take it from .env.local (DEMO_PASSWORD), so
 * Claude can sign in to demo accounts itself (aike, 2026-12-13). Against any other host (the live site) it
 * must still be passed as E2E_PASSWORD, for one run only.
 */
const LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(process.env.E2E_BASE_URL ?? "http://localhost:3000");
export const PASSWORD = process.env.E2E_PASSWORD || (LOCAL ? DEMO_PASSWORD : "");

export const ACCOUNTS = {
  student: "2099gstudent@live.mcl.edu.ph",
  adviser: "2099radviser@live.mcl.edu.ph",
  coordinator: "2099mcoordinator@live.mcl.edu.ph",
  hte: "northpeak@example.com",
  ospge: "2099oospge@live.mcl.edu.ph",
  admin: "2099aadmin@live.mcl.edu.ph",
} as const;
export type Role = keyof typeof ACCOUNTS;

/** Demo records the tests refer to (synthetic seed data). */
export const DEMO = {
  gian: "fa96ba1f-de93-4a76-87ce-516a4475c58c", // BSIT, adviser Ramon, supervisor NorthPeak
  carlo: "b435c3e1-0fa5-49ad-a897-8b7ab0de3bb8", // BSCS: another program, adviser and company
};

export async function signIn(page: Page, who: Role | string, password = PASSWORD) {
  if (!password) throw new Error("Set E2E_PASSWORD to the demo accounts' password.");
  await page.goto("/login");
  await page.fill("#email", ACCOUNTS[who as Role] ?? who);
  await page.fill("#password", password);
  await Promise.all([page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 30_000 }), page.click("button[type=submit]")]);
  await page.waitForLoadState("networkidle");
}

/** The ?ok= / ?error= message a server action redirects back with. */
export function flash(page: Page) {
  const u = new URL(page.url());
  return { ok: u.searchParams.get("ok"), error: u.searchParams.get("error") };
}

/** Clicks a submit button and waits for the redirect that carries ?ok= or ?error=. */
export async function submit(page: Page, button: Locator) {
  const before = page.url();
  await Promise.all([
    page.waitForURL((u) => (u.searchParams.has("ok") || u.searchParams.has("error")) && u.href !== before, { timeout: 45_000 }).catch(() => {}),
    button.first().click(),
  ]);
  await page.waitForLoadState("networkidle").catch(() => {});
  return flash(page);
}

/** The first visible form that has a field with this name (edit forms folded in <details> are skipped). */
export function formWith(page: Page, field: string, text?: string) {
  let f = page.locator("form:visible").filter({ has: page.locator(`[name="${field}"]`) });
  if (text) f = f.filter({ hasText: text });
  return f.first();
}

/** Radios styled as buttons are visually hidden; click them like a label click does. */
export async function pick(radio: Locator) {
  await radio.first().evaluate((e: HTMLElement) => e.click());
}

export async function expectSaved(result: { ok: string | null; error: string | null }) {
  expect(result.error, `server said: ${result.error}`).toBeNull();
  expect(result.ok).toBeTruthy();
}

/** A one-page PDF with the given text, for upload tests. */
export function makePdf(dir: string, name: string, text: string) {
  const content = `BT /F1 18 Tf 72 720 Td (${text.replace(/[()\\]/g, "")}) Tj ET`;
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objs.forEach((o, i) => {
    offsets.push(out.length);
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offsets.map((o) => String(o).padStart(10, "0") + " 00000 n \n").join("");
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, name);
  fs.writeFileSync(file, out);
  return file;
}
