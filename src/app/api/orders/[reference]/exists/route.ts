import { queryOne } from "@/lib/db";
import { ok } from "@/lib/api";

export async function GET(_request: Request, { params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  const order = queryOne<{ reference: string }>("SELECT reference FROM orders WHERE reference = ?", [
    decodeURIComponent(reference).toUpperCase(),
  ]);
  return ok({ exists: Boolean(order) });
}
