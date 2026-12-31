#!/usr/bin/env node
/**
 * Sets a user's password (e.g. to replace the seeded demo credentials before
 * going live).
 *
 *   node scripts/set-password.mjs admin@morgandeals.com 'NewStrongPassword!42'
 *
 * The user must already exist; this does not create accounts.
 */
import { DatabaseSync } from "node:sqlite";
import { existsSync } from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";

const [email, password] = process.argv.slice(2);

if (!email || !password) {
  console.error("usage: node scripts/set-password.mjs <email> <new-password>");
  process.exit(1);
}
if (password.length < 10) {
  console.error("Refusing to set a password shorter than 10 characters.");
  process.exit(1);
}

const dbPath = process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "morgan-deals.db");
if (!existsSync(dbPath)) {
  console.error(`No database at ${dbPath} — start the app once so it self-seeds.`);
  process.exit(1);
}

const db = new DatabaseSync(dbPath);
const user = db.prepare("SELECT id, role FROM users WHERE lower(email) = lower(?)").get(email);
if (!user) {
  console.error(`No user with email ${email}`);
  process.exit(1);
}

const hash = bcrypt.hashSync(password, 12);
db.prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?").run(hash, user.id);

// Any outstanding reset links for this account are now void.
db.prepare("UPDATE password_resets SET used_at = datetime('now') WHERE user_id = ? AND used_at IS NULL").run(user.id);

console.log(`Password updated for ${email} (${user.role}). Existing sessions remain valid until they expire.`);
db.close();
