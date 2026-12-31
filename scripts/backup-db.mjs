#!/usr/bin/env node
/**
 * Consistent SQLite backup while the app keeps running.
 *
 *   node scripts/backup-db.mjs [destination-directory]
 *
 * Uses `VACUUM INTO`, which writes a defragmented copy of the live database
 * without locking writers, so it is safe to run from cron on a live site.
 */
import { DatabaseSync } from "node:sqlite";
import { existsSync, mkdirSync, readdirSync, statSync, unlinkSync } from "node:fs";
import path from "node:path";

const dbPath = process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "morgan-deals.db");
if (!existsSync(dbPath)) {
  console.error(`No database at ${dbPath}`);
  process.exit(1);
}

const outDir = process.argv[2] ?? path.join(process.cwd(), "backups");
if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });

const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const target = path.join(outDir, `morgan-deals-${stamp}.db`);

const db = new DatabaseSync(dbPath, { readOnly: true });
db.exec(`VACUUM INTO '${target.replace(/'/g, "''")}'`);
db.close();

const size = (statSync(target).size / 1024 / 1024).toFixed(2);
console.log(`backup written: ${target} (${size} MB)`);

// Keep the last 14 backups.
const files = readdirSync(outDir)
  .filter((name) => /^morgan-deals-.*\.db$/.test(name))
  .map((name) => path.join(outDir, name))
  .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);

for (const file of files.slice(14)) {
  unlinkSync(file);
  console.log(`pruned ${path.basename(file)}`);
}
