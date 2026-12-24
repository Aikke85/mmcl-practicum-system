// Sealed grades and evaluations (SEC-1): an edited value, or one moved from another student or column, is refused
// and reported as failed, never as empty. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

process.env.ENCRYPTION_KEY = randomBytes(32).toString("hex");
process.env.HMAC_KEY = randomBytes(32).toString("hex");
const { IntegrityError, openFor, openText, sealFor, sealText } = await import("../lib/crypto.ts");
const { openAuditDetails, openRecord, sealAuditValues, sealRecord } = await import("../lib/sealed.ts");

const GIAN = "11111111-1111-4111-8111-111111111111";
const BEA = "22222222-2222-4222-8222-222222222222";
const FAILED = { value: null, failed: true };

test("a grade round trip, and the token shows nothing", () => {
  const value = { grade: "1.50", notes: "Señor project: mahusay" };
  const token = sealRecord("final_grade.grade_enc", GIAN, value);
  assert.match(token, /^etm2\.[A-Za-z0-9+/=]+\.[0-9a-f]{64}$/);
  assert.ok(!token.includes("1.50"));
  assert.deepEqual(openRecord("final_grade.grade_enc", GIAN, token), { value, failed: false });
});

test("the same grade never gives the same token", () => {
  const value = { grade: "1.50", notes: null };
  assert.notEqual(sealRecord("final_grade.grade_enc", GIAN, value), sealRecord("final_grade.grade_enc", GIAN, value));
});

test("a grade copied to another student is refused", () => {
  const token = sealRecord("final_grade.grade_enc", GIAN, { grade: "1.00", notes: null });
  assert.deepEqual(openRecord("final_grade.grade_enc", BEA, token), FAILED);
});

test("a value copied to another column is refused", () => {
  const token = sealRecord("placement.presentation_enc", GIAN, { score: 99, comments: null });
  assert.deepEqual(openRecord("final_grade.grade_enc", GIAN, token), FAILED);
});

test("any changed byte is refused, in the IV, the ciphertext or the HMAC", () => {
  const token = sealFor("ctx", "secret");
  const [v, body, hmac] = token.split(".");
  const bytes = Buffer.from(body, "base64");
  for (let i = 0; i < bytes.length; i++) {
    const changed = Buffer.from(bytes);
    changed[i] ^= 1;
    assert.throws(() => openFor("ctx", `${v}.${changed.toString("base64")}.${hmac}`), IntegrityError);
  }
  const other = (hmac[0] === "0" ? "1" : "0") + hmac.slice(1);
  assert.throws(() => openFor("ctx", `${v}.${body}.${other}`), IntegrityError);
});

test("malformed tokens, plain text and an emptied token are failures, not empty values", () => {
  for (const bad of ["", "1.00", "etm2", "etm2..", "etm2.AAAA.zz", `${sealFor("x", "y")}.extra`]) {
    assert.deepEqual(openRecord("final_grade.grade_enc", GIAN, bad), FAILED, `token: ${bad}`);
  }
});

test("old etm1 tokens still open, and the two kinds are not interchangeable", () => {
  const old = sealText("09171234567");
  assert.equal(openText(old), "09171234567");
  assert.throws(() => openFor("ctx", old), IntegrityError);
  assert.throws(() => openFor("ctx", old.replace("etm1", "etm2")), IntegrityError);
  const sealed = sealFor("ctx", "x");
  assert.throws(() => openText(sealed), IntegrityError);
  assert.throws(() => openText(sealed.replace("etm2", "etm1")), IntegrityError);
});

test("a row not converted yet gives its plain value; a sealed value always wins over it", () => {
  const plain = { grade: "2.00", notes: null };
  assert.deepEqual(openRecord("final_grade.grade_enc", GIAN, null, plain), { value: plain, failed: false });
  const token = sealRecord("final_grade.grade_enc", GIAN, { grade: "1.75", notes: null });
  assert.equal(openRecord("final_grade.grade_enc", GIAN, token, plain).value?.grade, "1.75");
  assert.deepEqual(openRecord("final_grade.grade_enc", BEA, token, plain), FAILED);
});

test("audit values open for their own entry only; old entries are unchanged", () => {
  const sealed = sealAuditValues("placement.grade", GIAN, { final_grade: "1.50", previous: "2.00" });
  const details = { via: "grade_sheet", sealed };
  assert.ok(!JSON.stringify(details).includes("1.50"));
  assert.deepEqual(openAuditDetails("placement.grade", GIAN, details), { final_grade: "1.50", previous: "2.00", via: "grade_sheet" });
  assert.deepEqual(openAuditDetails("placement.grade", BEA, details), { via: "grade_sheet", values: "Integrity check failed" });
  assert.deepEqual(openAuditDetails("placement.grade", GIAN, { final_grade: "2.00" }), { final_grade: "2.00" });
  assert.equal(openAuditDetails("placement.grade", GIAN, null), null);
});
