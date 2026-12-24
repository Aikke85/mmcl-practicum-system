import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "crypto";

// Encrypt-then-MAC (EtM): AES-256-CBC encryption, then HMAC-SHA256 over the
// IV + ciphertext. Decryption refuses to run unless the HMAC verifies first,
// so tampered records are detected before they are used.
//
// Keys come from the environment (never from the database or the repo):
//   ENCRYPTION_KEY  64 hex chars (32 bytes) for AES-256
//   HMAC_KEY        64 hex chars (32 bytes) for HMAC-SHA256

export class IntegrityError extends Error {
  constructor() {
    super("Integrity check failed: the record was modified or the key is wrong.");
    this.name = "IntegrityError";
  }
}

function key(name: "ENCRYPTION_KEY" | "HMAC_KEY") {
  const hex = process.env[name];
  if (!hex || !/^[0-9a-fA-F]{64}$/.test(hex)) {
    throw new Error(`${name} must be set to 64 hex characters (32 bytes). See README.`);
  }
  return Buffer.from(hex, "hex");
}

function mac(data: Buffer) {
  return createHmac("sha256", key("HMAC_KEY")).update(data).digest();
}

/** HMAC-SHA256 of a short secret (supervisor activation codes), hex. The secret itself is never stored. */
export function keyedHash(text: string) {
  return mac(Buffer.from(text, "utf8")).toString("hex");
}

/** Compares two hex digests in constant time. */
export function sameHash(a: string, b: string) {
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  return x.length === y.length && x.length > 0 && timingSafeEqual(x, y);
}

/** Encrypts bytes. Returns IV + ciphertext and the HMAC over them (hex). */
export function encryptBytes(plain: Buffer) {
  const iv = randomBytes(16);
  const cipher = createCipheriv("aes-256-cbc", key("ENCRYPTION_KEY"), iv);
  const payload = Buffer.concat([iv, cipher.update(plain), cipher.final()]);
  return { payload, hmac: mac(payload).toString("hex") };
}

/** Verifies the HMAC, then decrypts. Throws IntegrityError on mismatch. */
export function decryptBytes(payload: Buffer, hmacHex: string) {
  const expected = mac(payload);
  const given = Buffer.from(hmacHex, "hex");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    throw new IntegrityError();
  }
  const decipher = createDecipheriv("aes-256-cbc", key("ENCRYPTION_KEY"), payload.subarray(0, 16));
  return Buffer.concat([decipher.update(payload.subarray(16)), decipher.final()]);
}

/** Encrypts a string into one storable token: "etm1.<base64 iv+ct>.<hex hmac>". */
export function sealText(text: string) {
  const { payload, hmac } = encryptBytes(Buffer.from(text, "utf8"));
  return `etm1.${payload.toString("base64")}.${hmac}`;
}

export function openText(token: string) {
  const [version, body, hmac] = token.split(".");
  if (version !== "etm1" || !body || !hmac) throw new IntegrityError();
  return decryptBytes(Buffer.from(body, "base64"), hmac).toString("utf8");
}

// Same protection, with the record's identity (its column and id) included in the HMAC, so a valid token
// copied to another record is refused. The context is hashed first to a fixed length, so it can't run
// into the payload. It is not secret and is not stored in the token.
function contextMac(context: string, payload: Buffer) {
  return mac(Buffer.concat([createHash("sha256").update(`etm2:${context}`).digest(), payload]));
}

/** Encrypts a string for one record: "etm2.<base64 iv+ct>.<hex hmac>". Only opens with the same context. */
export function sealFor(context: string, text: string) {
  const { payload } = encryptBytes(Buffer.from(text, "utf8"));
  return `etm2.${payload.toString("base64")}.${contextMac(context, payload).toString("hex")}`;
}

/** Verifies the HMAC for this record, then decrypts. Throws IntegrityError on any mismatch. */
export function openFor(context: string, token: string) {
  const [version, body, hmac, extra] = token.split(".");
  if (version !== "etm2" || !body || !hmac || extra !== undefined) throw new IntegrityError();
  const payload = Buffer.from(body, "base64");
  if (!sameHash(contextMac(context, payload).toString("hex"), hmac)) throw new IntegrityError();
  const decipher = createDecipheriv("aes-256-cbc", key("ENCRYPTION_KEY"), payload.subarray(0, 16));
  return Buffer.concat([decipher.update(payload.subarray(16)), decipher.final()]).toString("utf8");
}

export function sealOptional(text: string | null | undefined) {
  const trimmed = text?.trim();
  return trimmed ? sealText(trimmed) : null;
}

/** Decrypts for display. Returns a marker instead of throwing on tampering. */
export function openForDisplay(token: string | null | undefined) {
  if (!token) return "";
  try {
    return openText(token);
  } catch {
    return "[integrity check failed]";
  }
}
