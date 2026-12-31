#!/usr/bin/env node
/**
 * Seeds the Hubtel / Ako credentials into the settings table (server-side only).
 *
 *   node scripts/set-integration-keys.mjs
 *
 * Values come from the environment so no secret is ever committed. Anything set
 * in .env.local / the shell wins over the database at runtime — see
 * src/lib/settings.ts.
 */
import { DatabaseSync } from "node:sqlite";
import { existsSync } from "node:fs";
import path from "node:path";

const dbPath = process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "morgan-deals.db");
if (!existsSync(dbPath)) {
  console.error(`No database at ${dbPath} — start the app once so it self-seeds.`);
  process.exit(1);
}

const entries = [
  ["hubtel_client_id", process.env.HUBTEL_CLIENT_ID, true],
  ["hubtel_client_secret", process.env.HUBTEL_CLIENT_SECRET, true],
  ["hubtel_merchant_account", process.env.HUBTEL_MERCHANT_ACCOUNT, true],
  ["hubtel_disbursement_account", process.env.HUBTEL_DISBURSEMENT_ACCOUNT, true],
  ["hubtel_base_url", process.env.HUBTEL_BASE_URL, false],
  ["hubtel_checkout_base_url", process.env.HUBTEL_CHECKOUT_BASE_URL, false],
  ["hubtel_status_base_url", process.env.HUBTEL_STATUS_BASE_URL, false],
  ["hubtel_force_simulator", process.env.HUBTEL_FORCE_SIMULATOR, false],
  ["ako_api_key", process.env.AKO_API_KEY, true],
  ["ako_api_secret", process.env.AKO_API_SECRET, true],
  ["ako_base_url", process.env.AKO_BASE_URL, false],
  ["ako_webhook_secret", process.env.AKO_WEBHOOK_SECRET, true],
].filter(([, value]) => typeof value === "string" && value.trim() !== "");

if (!entries.length) {
  console.error("No HUBTEL_* / AKO_* environment variables found. Source your .env.local first.");
  process.exit(1);
}

const db = new DatabaseSync(dbPath);
const upsert = db.prepare(
  `INSERT INTO settings (key, value, is_secret, updated_at) VALUES (?, ?, ?, datetime('now'))
   ON CONFLICT(key) DO UPDATE SET value = excluded.value, is_secret = excluded.is_secret, updated_at = datetime('now')`,
);

for (const [key, value, secret] of entries) {
  upsert.run(key, value.trim(), secret ? 1 : 0);
  console.log(`set ${key}${secret ? " (secret)" : ""}`);
}

db.close();
console.log(`\n${entries.length} integration setting(s) written to ${dbPath}`);
