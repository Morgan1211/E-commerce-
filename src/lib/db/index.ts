import { DatabaseSync } from "node:sqlite";
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { SCHEMA_SQL } from "./schema";
import { seedDatabase } from "./seed";

/**
 * A single SQLite connection is shared across the server process.
 * `node:sqlite` is synchronous, which keeps queries simple and fast for
 * this workload (single-node storefront + admin console).
 */
declare global {
  var __morganDealsDb: DatabaseSync | undefined;
}

const DB_DIR = path.join(process.cwd(), "data");
const DB_PATH = process.env.DATABASE_PATH ?? path.join(DB_DIR, "morgan-deals.db");

function createConnection(): DatabaseSync {
  if (!existsSync(DB_DIR)) mkdirSync(DB_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec(SCHEMA_SQL);
  seedDatabase(db);
  return db;
}

export function getDb(): DatabaseSync {
  if (!globalThis.__morganDealsDb) {
    globalThis.__morganDealsDb = createConnection();
  }
  return globalThis.__morganDealsDb;
}

type Param = string | number | null | bigint | Uint8Array;

/** Returns plain objects (node:sqlite rows have a null prototype). */
export function query<T = Record<string, unknown>>(sql: string, params: Param[] = []): T[] {
  const rows = getDb().prepare(sql).all(...params) as Record<string, unknown>[];
  return rows.map((row) => ({ ...row })) as T[];
}

export function queryOne<T = Record<string, unknown>>(sql: string, params: Param[] = []): T | null {
  const row = getDb().prepare(sql).get(...params) as Record<string, unknown> | undefined;
  return row ? ({ ...row } as T) : null;
}

export function execute(sql: string, params: Param[] = []) {
  const result = getDb().prepare(sql).run(...params);
  return {
    changes: Number(result.changes ?? 0),
    lastInsertRowid: Number(result.lastInsertRowid ?? 0),
  };
}

export function transaction<T>(fn: (db: DatabaseSync) => T): T {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn(db);
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function stringifyJson(value: unknown) {
  return JSON.stringify(value ?? null);
}

export { DB_PATH };
