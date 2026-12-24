// Walk Student 7 (Endorsements), 2026-12-14, aike: Refine, fix F1 and F2. Synthetic data only. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const { slotsFullMessage } = await import("../lib/endorsement-slots.ts");

// F1: a student at the request limit saw the whole form greyed out first, with nothing saying how to free a slot.
test("F1: with room for another request there is no message", () => {
  assert.equal(slotsFullMessage({ requested: 1, issued: 1, limit: 3 }), null);
});

test("F1: at the limit the message names both ways to free a slot when both apply", () => {
  const m = slotsFullMessage({ requested: 1, issued: 2, limit: 3 })!;
  assert.match(m, /^You have 3 open requests, the most allowed at a time\./);
  assert.match(m, /withdraw a request that is still waiting/);
  assert.match(m, /Did the company accept you\?/);
});

test("F1: only the ways that apply are named", () => {
  assert.doesNotMatch(slotsFullMessage({ requested: 0, issued: 3, limit: 3 })!, /withdraw/);
  assert.doesNotMatch(slotsFullMessage({ requested: 3, issued: 0, limit: 3 })!, /accept you/);
});

test("F1: a limit of one reads in the singular", () => {
  assert.match(slotsFullMessage({ requested: 1, issued: 0, limit: 1 })!, /^You have 1 open request, the most allowed at a time\./);
});

// F2: on the coordinator's Letters issued table the reference wrapped ("END-2026-" / "0026") at 1280 px.
test("F2: the reference and issued date in Letters issued stay on one line", () => {
  const page = readFileSync(new URL("../app/coordinator/endorsements/page.tsx", import.meta.url), "utf8");
  assert.match(page, /<Td className="whitespace-nowrap">\{e\.reference_no\}<\/Td>/);
  assert.match(page, /<Td className="whitespace-nowrap">\{formatDate\(e\.issued_at\)\}<\/Td>/);
  assert.match(page, /items-center whitespace-nowrap text-xs font-semibold text-action">\s*View letter/);
});

test("F3: the host evaluation notice links the adviser and the staff to the student", () => {
  const actions = readFileSync(new URL("../app/student/actions.ts", import.meta.url), "utf8");
  const start = actions.indexOf("export async function submitHostEvaluation");
  const body = actions.slice(start, actions.indexOf("\nexport ", start + 1));
  assert.match(body, /notify\(\[ids\.adviser\], title, [^,]+, `\/faculty\/students\/\$\{placement\.id\}`\)/);
  assert.match(body, /notify\(await programNoticeReceivers\(me\.program_id\), title, [^,]+, `\/coordinator\/students\/\$\{placement\.id\}`\)/);
});
