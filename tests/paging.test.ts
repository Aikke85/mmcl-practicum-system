// Pages for long lists (lib/paging.ts).
import { test } from "node:test";
import assert from "node:assert/strict";

const { listHref, pageNumbers, paginate, textMatches } = await import("../lib/paging.ts");
const list = Array.from({ length: 208 }, (_, i) => i + 1);

test("paging: every row is on exactly one page", () => {
  const seen = Array.from({ length: 9 }, (_, i) => paginate(list, i + 1).rows).flat();
  assert.deepEqual(seen, list);
  const last = paginate(list, "9");
  assert.deepEqual([last.from, last.to, last.total, last.pages], [201, 208, 208, 9]);
});

test("paging: a bad page number becomes the nearest real page", () => {
  for (const [asked, got] of [[undefined, 1], ["", 1], ["abc", 1], ["0", 1], ["-4", 1], ["999", 9], ["2.7", 2], ["Infinity", 9]] as const) assert.equal(paginate(list, asked).page, got, String(asked));
  assert.deepEqual(paginate([], "3"), { rows: [], page: 1, pages: 1, total: 0, from: 0, to: 0 });
});

test("paging: numbers show the ends and the neighbours, with gaps marked", () => {
  assert.deepEqual(pageNumbers(1, 9), [1, 2, null, 9]);
  assert.deepEqual(pageNumbers(5, 9), [1, null, 4, 5, 6, null, 9]);
  assert.deepEqual(pageNumbers(2, 3), [1, 2, 3]);
});

test("paging: links keep the search and leave out empty values and page 1", () => {
  assert.equal(listHref("/x", { q: "a&b", show: "", page: 2 }), "/x?q=a%26b&page=2");
  assert.equal(listHref("/x", { q: undefined, page: 1 }), "/x");
});

test("paging: search ignores case and matches any value", () => {
  assert.equal(textMatches(" CALAMBA ", [null, "Calamba, Laguna"]), true);
  assert.equal(textMatches("cebu", ["Calamba", undefined]), false);
  assert.equal(textMatches("", [null]), true);
});
