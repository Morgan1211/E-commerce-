#!/usr/bin/env node
// Removes the local SQLite database so the next server start re-seeds it.
import { rm } from "node:fs/promises";
import { existsSync } from "node:fs";

const files = ["data/morgan-deals.db", "data/morgan-deals.db-wal", "data/morgan-deals.db-shm"];
for (const f of files) {
  if (existsSync(f)) {
    await rm(f, { force: true });
    console.log(`removed ${f}`);
  }
}
console.log("Database reset. Restart the app to re-seed demo data.");
