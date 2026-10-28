// Adds ENCRYPTION_KEY and HMAC_KEY (32 random bytes each, hex) to .env.local
// if they are not there yet. Existing values are never changed, because
// changing them makes previously encrypted data unreadable.
import { randomBytes } from "crypto";
import { existsSync, readFileSync, appendFileSync } from "fs";

const file = ".env.local";
const current = existsSync(file) ? readFileSync(file, "utf8") : "";
const lines = [];
for (const name of ["ENCRYPTION_KEY", "HMAC_KEY"]) {
  if (new RegExp(`^${name}=`, "m").test(current)) console.log(`${name} already set, left unchanged`);
  else lines.push(`${name}=${randomBytes(32).toString("hex")}`);
}
if (lines.length) {
  appendFileSync(file, `${current.endsWith("\n") || !current ? "" : "\n"}${lines.join("\n")}\n`);
  console.log(`Added ${lines.length} key(s) to ${file}. Back them up: losing them makes encrypted data unreadable.`);
}
