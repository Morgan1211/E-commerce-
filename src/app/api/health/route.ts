import { NextResponse } from "next/server";
import { queryOne } from "@/lib/db";
import { DB_PATH } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * Liveness/readiness probe for hosts and uptime monitors.
 * Returns 200 only when the database answers a real query.
 */
export async function GET() {
  const startedAt = Date.now();
  try {
    const row = queryOne<{ products: number; orders: number }>(
      `SELECT (SELECT COUNT(*) FROM products) AS products,
              (SELECT COUNT(*) FROM orders) AS orders`,
    );
    return NextResponse.json(
      {
        ok: true,
        service: "morgan-deals",
        uptimeSeconds: Math.round(process.uptime()),
        latencyMs: Date.now() - startedAt,
        database: { path: DB_PATH.split("/").pop(), products: row?.products ?? 0, orders: row?.orders ?? 0 },
        node: process.version,
        timestamp: new Date().toISOString(),
      },
      { headers: { "cache-control": "no-store" } },
    );
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "unhealthy" },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }
}
