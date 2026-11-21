// Read-only backup of the Supabase project (the Free plan has no automatic backups).
//
//   npm run backup                      -> ../backups/<YYYY-MM-DD>/ next to this repo
//   BACKUP_DIR=D:\somewhere npm run backup
//
// What it saves:
//   tables/<table>.json   every row of every table in the public schema (found from the API itself,
//                         so new tables are included without editing this file)
//   documents/...         every object in the private "documents" bucket, byte for byte. These files
//                         are already encrypted (AES-256-CBC + HMAC), so the backup holds no readable
//                         document. Keep the encryption keys from .env.local somewhere safe as well,
//                         or the files can't be opened after a restore.
//   manifest.json         row counts, file count and bytes, and when it ran
//
// Only the last 14 dated folders are kept. The folder is outside the repo and is never committed.
// Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY (read from .env.local by the npm script).
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY. Run it with: npm run backup");
  process.exit(1);
}
const sb = createClient(url, key, { auth: { persistSession: false } });
const KEEP = 14;
const PAGE = 1000;

const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const root = process.env.BACKUP_DIR ?? path.resolve(import.meta.dirname, "..", "..", "backups");
const dir = path.join(root, day);
fs.mkdirSync(path.join(dir, "tables"), { recursive: true });

// 1. Tables: PostgREST describes every exposed table at /rest/v1/.
const spec = await (await fetch(`${url}/rest/v1/`, { headers: { apikey: key, Authorization: `Bearer ${key}`, Accept: "application/openapi+json" } })).json();
const tables = Object.keys(spec.definitions ?? {}).sort();
if (!tables.length) {
  console.error("Could not list the tables from the API.");
  process.exit(1);
}
const counts = {};
for (const table of tables) {
  const rows = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await sb.from(table).select("*").range(from, from + PAGE - 1);
    if (error) {
      // Views or tables without SELECT rights: record the problem and keep going.
      counts[table] = `error: ${error.message}`;
      break;
    }
    rows.push(...data);
    if (data.length < PAGE) break;
  }
  if (typeof counts[table] !== "string") {
    fs.writeFileSync(path.join(dir, "tables", `${table}.json`), JSON.stringify(rows));
    counts[table] = rows.length;
  }
}

// 2. Storage: walk the documents bucket and copy each object.
const BUCKET = "documents";
let files = 0;
let bytes = 0;
const failed = [];
async function walk(prefix) {
  for (let offset = 0; ; offset += PAGE) {
    const { data, error } = await sb.storage.from(BUCKET).list(prefix, { limit: PAGE, offset });
    if (error) throw new Error(`listing ${prefix || "/"}: ${error.message}`);
    for (const entry of data) {
      const full = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.id === null) {
        await walk(full); // a folder
        continue;
      }
      const { data: blob, error: dlError } = await sb.storage.from(BUCKET).download(full);
      if (dlError || !blob) {
        failed.push(full);
        continue;
      }
      const buf = Buffer.from(await blob.arrayBuffer());
      const target = path.join(dir, BUCKET, ...full.split("/"));
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, buf);
      files += 1;
      bytes += buf.length;
    }
    if (data.length < PAGE) break;
  }
}
await walk("");

const manifest = { project: new URL(url).hostname.split(".")[0], ranAt: new Date().toISOString(), tables: counts, storage: { bucket: BUCKET, files, bytes, failed } };
fs.writeFileSync(path.join(dir, "manifest.json"), JSON.stringify(manifest, null, 2));

// 3. Keep the newest KEEP dated folders.
const dated = fs.readdirSync(root).filter((n) => /^\d{4}-\d{2}-\d{2}$/.test(n)).sort();
for (const old of dated.slice(0, Math.max(0, dated.length - KEEP))) fs.rmSync(path.join(root, old), { recursive: true, force: true });

const errors = Object.entries(counts).filter(([, v]) => typeof v === "string");
console.log(`Backup ${day} -> ${dir}`);
console.log(`Tables: ${tables.length} (${errors.length} with errors)`);
for (const [t, n] of Object.entries(counts)) console.log(`  ${t.padEnd(28)} ${n}`);
console.log(`Documents bucket: ${files} files, ${(bytes / 1024).toFixed(1)} KB${failed.length ? `, ${failed.length} failed` : ""}`);
console.log(`Kept ${Math.min(dated.length, KEEP)} dated backup(s) in ${root}`);
if (errors.length || failed.length) process.exit(2);
