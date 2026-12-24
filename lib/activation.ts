import { randomInt } from "crypto";

// Company supervisor activation codes (plan: docs/superpowers/plans/2026-12-15-microsoft-login.md).
// The coordinator sees a code once and gives it to the supervisor directly; only its HMAC is stored.

export const CODE_DAYS = 7;
export const CODE_MAX_ATTEMPTS = 5;
/** How long a verified code lets the supervisor finish setting a password. */
export const ACTIVATION_MINUTES = 15;

// No 0/O, 1/I/L: easy to read aloud and type.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** A new code such as "K7QM-3XPA" (8 characters, about 40 bits). */
export function generateCode() {
  let raw = "";
  for (let i = 0; i < 8; i++) raw += ALPHABET[randomInt(ALPHABET.length)];
  return `${raw.slice(0, 4)}-${raw.slice(4)}`;
}

/** What the supervisor typed, as stored: upper case, no spaces or dashes. */
export function normalizeCode(input: string) {
  return input.toUpperCase().replace(/[\s-]/g, "");
}

/** Whether the text could be a code at all (so a password is not tried as one). */
export function looksLikeCode(input: string) {
  const n = normalizeCode(input);
  return n.length === 8 && [...n].every((c) => ALPHABET.includes(c));
}

/** The text that is hashed: tied to one account, so a code can't be reused for another. */
export function codeMessage(userId: string, code: string) {
  return `hte-activation:${userId}:${normalizeCode(code)}`;
}

export type ActivationRow = { expires_at: string; attempts: number; used_at: string | null; revoked_at: string | null };

/** Why a stored code can't be used any more, or null when it still can. */
export function activationProblem(row: ActivationRow | null, now = new Date()): "none" | "used" | "revoked" | "expired" | "locked" | null {
  if (!row) return "none";
  if (row.used_at) return "used";
  if (row.revoked_at) return "revoked";
  if (new Date(row.expires_at).getTime() <= now.getTime()) return "expired";
  if (row.attempts >= CODE_MAX_ATTEMPTS) return "locked";
  return null;
}

export function expiryFrom(now = new Date()) {
  return new Date(now.getTime() + CODE_DAYS * 24 * 60 * 60 * 1000);
}
