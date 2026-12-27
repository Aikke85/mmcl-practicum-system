// Which links show the loading bar (lib/nav-progress.ts).
import { test } from "node:test";
import assert from "node:assert/strict";

const { changesPage } = await import("../lib/nav-progress.ts");
const HERE = "https://app.example/student/companies?q=web";

test("loading bar: another page, another search or another list page", () => {
  for (const href of ["/student", "/student/companies", "/student/companies?q=web&page=2", "https://app.example/faq#x"]) assert.equal(changesPage(href, HERE), true, href);
});

test("loading bar: not for the same page, a jump on it, files, mail or other sites", () => {
  for (const href of ["/student/companies?q=web", "#map", "/student/companies?q=web#company-1", "/api/files/1", "mailto:a@example.com", "https://other.example/student"]) assert.equal(changesPage(href, HERE), false, href);
});
