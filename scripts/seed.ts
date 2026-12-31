/**
 * Manual seed entry point.
 *
 * The app self-seeds on first boot (src/lib/db/index.ts), so this script is only
 * needed when you want to force demo data into an existing database without
 * deleting it. It is idempotent: seedDatabase() checks a stored SEED_VERSION and
 * only writes when the version changes.
 *
 * Usage: npm run db:seed
 */
import { DatabaseSync } from "node:sqlite";
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { SCHEMA_SQL } from "../src/lib/db/schema";
import { seedDatabase } from "../src/lib/db/seed";

const root = process.cwd();
const dir = path.join(root, "data");
const dbPath = process.env.DATABASE_PATH ?? path.join(dir, "morgan-deals.db");

if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
if (!existsSync(dbPath)) console.log(`creating ${dbPath}`);

const db = new DatabaseSync(dbPath);
db.exec(SCHEMA_SQL);
seedDatabase(db);

const count = (table: string) =>
  (db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;

console.log("Seed complete:", {
  categories: count("categories"),
  products: count("products"),
  users: count("users"),
  orders: count("orders"),
  coupons: count("coupons"),
  reviews: count("reviews"),
});

db.close();
