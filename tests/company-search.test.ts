// Student Companies search, including by location (PRE-10). Synthetic data only. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
const { companyMatches, postingMatches, searchCompanies } = await import("../lib/company-search.ts");

const co = (id: string, name: string, city: string | null, address: string | null = null, industry: string | null = null) => ({ id, name, city, address, industry, description: null });
const post = (company_id: string, title: string, skill_tags: string[] = []) => ({ company_id, title, description: null, skill_tags });

const makati = co("c1", "North Peak Labs", "Makati", "12 Ayala Ave", "Software");
const laguna = co("c2", "Riverbend Foods", "Calamba", "Km 50, Laguna", "Food");
const noCity = co("c3", "Blank Co", null);

test("an empty query matches everything", () => {
  assert.equal(companyMatches(makati, ""), true);
  assert.equal(companyMatches(noCity, "   "), true);
  assert.equal(postingMatches(post("c3", "Intern"), noCity, ""), true);
});

test("a city matches the company's city, ignoring case and spaces", () => {
  assert.equal(companyMatches(makati, "  makati "), true);
  assert.equal(companyMatches(laguna, "makati"), false);
  assert.equal(companyMatches(noCity, "makati"), false);
});

test("an area in the address matches", () => {
  assert.equal(companyMatches(laguna, "laguna"), true);
  assert.equal(companyMatches(makati, "ayala"), true);
});

test("name and industry still match", () => {
  assert.equal(companyMatches(makati, "north peak"), true);
  assert.equal(companyMatches(laguna, "food"), true);
});

test("a posting matches by its own fields or by its company's location", () => {
  assert.equal(postingMatches(post("c1", "Web intern", ["React"]), makati, "react"), true);
  assert.equal(postingMatches(post("c1", "Web intern"), makati, "makati"), true);
  assert.equal(postingMatches(post("c2", "QA intern"), laguna, "makati"), false);
});

test("searchCompanies keeps companies that match, or that have a matching posting", () => {
  const companies = [makati, laguna, noCity];
  const postings = [post("c2", "Data intern", ["SQL"])];
  assert.deepEqual(searchCompanies(companies, postings, "makati").map((c) => c.id), ["c1"]);
  assert.deepEqual(searchCompanies(companies, postings, "sql").map((c) => c.id), ["c2"]);
  assert.deepEqual(searchCompanies(companies, postings, "").map((c) => c.id), ["c1", "c2", "c3"]);
  assert.deepEqual(searchCompanies(companies, postings, "nowhere").map((c) => c.id), []);
});

test("PRE-12: an allowance counts unless it is blank or says there is none", async () => {
  const { givesAllowance } = await import("../lib/company-search.ts");
  for (const yes of ["P500 a day", "₱3,000 a month", "Transport only", "Not much, 100/day"]) assert.equal(givesAllowance(yes), true, yes);
  for (const no of [null, "", "  ", "None", "none.", "No allowance", "N/A", "na", "0", "Wala", "Unpaid"]) assert.equal(givesAllowance(no), false, String(no));
});
