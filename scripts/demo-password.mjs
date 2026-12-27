// The one password of every demo account (seed.mjs, demo-data.mjs and the browser tests). It is NOT in the
// repository: put DEMO_PASSWORD=... in .env.local on each machine. Share it privately.
import fs from "node:fs";

function fromEnvFile() {
  const file = ".env.local"; // npm scripts and Playwright run from the repository's root folder
  if (!fs.existsSync(file)) return "";
  return fs.readFileSync(file, "utf8").match(/^DEMO_PASSWORD=(.*)$/m)?.[1].trim().replace(/^"|"$/g, "") ?? "";
}

/** Empty when it is not set. */
export const DEMO_PASSWORD = process.env.DEMO_PASSWORD || fromEnvFile();

/** For scripts that create accounts: stops when the password is missing or too short. */
export function requireDemoPassword() {
  if (DEMO_PASSWORD.length < 12) throw new Error("Put DEMO_PASSWORD=... (at least 12 characters) in .env.local first. Ask the team for it.");
  return DEMO_PASSWORD;
}
