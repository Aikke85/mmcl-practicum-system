// Encrypt-then-MAC checks: a round trip works, and any change to the stored data
// or the wrong key is refused before decryption. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

process.env.ENCRYPTION_KEY = randomBytes(32).toString("hex");
process.env.HMAC_KEY = randomBytes(32).toString("hex");
const { decryptBytes, encryptBytes, IntegrityError, openForDisplay, openText, sealText } = await import("../lib/crypto.ts");

test("text round trip", () => {
  assert.equal(openText(sealText("09171234567")), "09171234567");
});

test("file round trip", () => {
  const file = randomBytes(5000);
  const { payload, hmac } = encryptBytes(file);
  assert.deepEqual(decryptBytes(payload, hmac), file);
});

test("a flipped byte in the ciphertext is refused", () => {
  const { payload, hmac } = encryptBytes(Buffer.from("guardian: Juan Dela Cruz"));
  payload[payload.length - 1] ^= 1;
  assert.throws(() => decryptBytes(payload, hmac), IntegrityError);
});

test("a changed IV is refused", () => {
  const { payload, hmac } = encryptBytes(Buffer.from("address"));
  payload[0] ^= 1;
  assert.throws(() => decryptBytes(payload, hmac), IntegrityError);
});

test("a wrong or cut HMAC is refused", () => {
  const { payload, hmac } = encryptBytes(Buffer.from("x"));
  assert.throws(() => decryptBytes(payload, "00".repeat(32)), IntegrityError);
  assert.throws(() => decryptBytes(payload, hmac.slice(0, 10)), IntegrityError);
});

test("the wrong HMAC key is refused", () => {
  const token = sealText("secret");
  process.env.HMAC_KEY = randomBytes(32).toString("hex");
  assert.throws(() => openText(token), IntegrityError);
  assert.equal(openForDisplay(token), "[integrity check failed]");
});

test("a malformed token is refused", () => {
  assert.throws(() => openText("not-a-token"), IntegrityError);
  assert.equal(openForDisplay(null), "");
});
