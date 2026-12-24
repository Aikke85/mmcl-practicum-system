// Package 8 part 2, proof from system-definition 4.7 (2026-12-07):
// PRE-6 the student proposes a company that is not on the partner list; the request reaches the
// coordinator's Endorsements page, and the company is recorded without an MOA for the OSPGE.
// Uses the demo student Gian (no open requests). Gian is placed, so (PRE-14) the test opens new requests for
// him first, as the coordinator would, and closes them again in afterAll. afterAll deletes the request, the notifications it sent
// and the proposed company E2E-PR-* (audit_log rows stay: it refuses deletes).
import { expect, test } from "@playwright/test";
import { DEMO, db, signIn, submit } from "./helpers";

const RUN = `E2E-PR-${Date.now().toString(36)}`;
const COMPANY = `${RUN} Proposed Systems`;

test.describe.configure({ mode: "serial" });

async function proposedCompany() {
  const { data } = await db.from("hte_company").select("hte_id").ilike("name", COMPANY);
  return data ?? [];
}

test.beforeAll(async () => {
  const { data } = await db.from("student_hte_preference").select("status").eq("placement_id", DEMO.gian).in("status", ["requested", "issued"]);
  expect(data, "Gian has an open endorsement request; this test needs none").toEqual([]);
  await db.from("placement").update({ new_endorsement_allowed: true }).eq("placement_id", DEMO.gian);
});

test.afterAll(async () => {
  await db.from("placement").update({ new_endorsement_allowed: false }).eq("placement_id", DEMO.gian);
  for (const { hte_id } of await proposedCompany()) {
    await db.from("student_hte_preference").delete().eq("hte_id", hte_id);
    await db.from("hte_company").delete().eq("hte_id", hte_id);
  }
  await db.from("notification").delete().eq("body", COMPANY);
});

test("PRE-6: the student proposes a new company, and the coordinator sees the request", async ({ page }) => {
  await signIn(page, "student");
  // An empty request is refused next to the fields (moved here from forms.spec: the form needs PRE-14 opened).
  await page.goto("/student/endorsements");
  await page.locator("#endorsement-form button[type=submit]").click();
  await expect(page.locator("#endorsement-form-choice-error")).toContainText(/Choose a company/);
  await expect(page.locator("#endorsement-form-recipient_name-error")).toContainText(/Enter who the letter is addressed to/);
  await expect(page.locator("#endorsement-form-company_address-error")).toContainText(/Enter the company's location/); // always asked (aike, 2026-12-13)

  const propose = async (name: string) => {
    await page.goto("/student/endorsements");
    // Gian is placed; with new requests opened (PRE-14) the form shows unfolded.
    // By field name: a wrapping label's name also takes in the select's chosen option text.
    await page.getByRole("combobox", { name: "Company" }).click();
    await page.getByRole("option", { name: "Other company (not on this list)" }).click();
    await page.locator("[name=company_name]").fill(name);
    await page.locator("[name=company_address]").fill("Synthetic address, Calamba");
    await page.locator("[name=recipient_name]").fill("E2E Recipient");
    return submit(page, page.getByRole("button", { name: "Send request" }));
  };

  const sent = await propose(COMPANY);
  expect(sent.error, `server said: ${sent.error}`).toBeNull();
  expect(sent.ok).toBe("Endorsement request sent to your coordinator.");
  const companies = await proposedCompany();
  expect(companies).toHaveLength(1);
  const hteId = companies[0].hte_id as string;
  expect((await db.from("moa").select("moa_id").eq("hte_id", hteId)).data).toEqual([]); // no MOA yet: the OSPGE follows it up
  const { data: request } = await db.from("student_hte_preference").select("status, company_address, recipient_name").eq("placement_id", DEMO.gian).eq("hte_id", hteId).single();
  expect(request).toEqual({ status: "requested", company_address: "Synthetic address, Calamba", recipient_name: "E2E Recipient" });

  // The same company typed again in other letters is not a second company, and not a second request.
  await propose(COMPANY.toLowerCase());
  await expect(page.getByText("You already have an open request for this company").first()).toBeVisible();
  expect(await proposedCompany()).toHaveLength(1);
  expect((await db.from("student_hte_preference").select("preference_id").eq("placement_id", DEMO.gian).eq("hte_id", hteId)).data).toHaveLength(1);

  await signIn(page, "coordinator");
  await page.goto("/coordinator/endorsements");
  await expect(page.getByText(COMPANY).first()).toBeVisible();
});
