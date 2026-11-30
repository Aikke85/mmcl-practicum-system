// Terms (DUR-2 terms part, package 6, 2026-11-30): the admin adds a term, makes it current, and switches
// back. The switch is real and shared by every portal, so afterAll first puts the original term back as
// current, then deletes the placements the switch made for the synthetic term E2E-TERM-*, then the term.
import { expect, test, type Page } from "@playwright/test";
import { db, signIn, submit } from "./helpers";

const NAME = `E2E-TERM-${Date.now().toString(36)}`;
let original: { id: string; name: string } | null = null;

async function termByName(name: string) {
  const { data } = await db.from("term").select("term_id, is_current").eq("name", name).maybeSingle();
  return data as { term_id: string; is_current: boolean } | null;
}

async function currentTerms() {
  const { data } = await db.from("term").select("term_id").eq("is_current", true);
  return (data ?? []).map((t) => t.term_id as string);
}

async function makeCurrent(page: Page, name: string) {
  await page.goto("/coordinator/settings?tab=programs");
  return submit(page, page.locator("tr").filter({ hasText: name }).getByRole("button", { name: "Make current" }));
}

test.describe.configure({ mode: "serial" });

test.describe("terms", () => {
  test.beforeAll(async () => {
    const { data } = await db.from("term").select("term_id, name").eq("is_current", true).single();
    original = { id: data!.term_id as string, name: data!.name as string };
  });

  test.afterAll(async () => {
    if (original && !(await currentTerms()).includes(original.id)) {
      const { error } = await db.rpc("set_current_term", { p_term_id: original.id });
      if (error) throw new Error(`Could not restore the current term: ${error.message}`);
    }
    const term = await termByName(NAME);
    if (term && !term.is_current) {
      await db.from("placement").delete().eq("term_id", term.term_id);
      await db.from("term").delete().eq("term_id", term.term_id);
    }
  });

  test("admin adds a term, makes it current, and switches back", async ({ page }) => {
    page.on("dialog", (d) => d.accept());
    await signIn(page, "admin");
    await page.goto("/coordinator/settings?tab=programs");
    await page.getByLabel("New term name").fill(NAME);
    await page.getByLabel("Make it current?").selectOption("0");
    const add = await submit(page, page.getByRole("button", { name: "Add term" }));
    expect(add.error, `server said: ${add.error}`).toBeNull();
    expect(add.ok).toBe(`${NAME} added.`);
    const added = await termByName(NAME);
    expect(added).toMatchObject({ is_current: false });

    const on = await makeCurrent(page, NAME);
    expect(on.error, `server said: ${on.error}`).toBeNull();
    expect(on.ok).toMatch(/^Current term changed\./);
    expect(await currentTerms()).toEqual([added!.term_id]);
    await expect(page.locator("tr").filter({ hasText: NAME }).getByText("Current", { exact: true })).toBeVisible();
    // The switch gives the students a practicum record in the new term.
    const { count } = await db.from("placement").select("placement_id", { count: "exact", head: true }).eq("term_id", added!.term_id);
    expect(count ?? 0).toBeGreaterThan(0);

    const back = await makeCurrent(page, original!.name);
    expect(back.error, `server said: ${back.error}`).toBeNull();
    expect(await currentTerms()).toEqual([original!.id]);
  });
});
