import { queryOne, execute } from "@/lib/db";
import { fail, handleError, ok } from "@/lib/api";
import { getHubtelConfig } from "@/lib/settings";
import { markOrderFailed, markOrderPaid } from "@/lib/services/orders";

/**
 * Sandbox payment simulator.
 * Only available while Hubtel credentials are NOT configured — it lets the
 * full order lifecycle be tested without touching a real payment account.
 */
export async function POST(request: Request) {
  try {
    const config = getHubtelConfig();
    if (config.configured) {
      return fail("Simulation is disabled while live Hubtel credentials are configured.", 403);
    }

    const { reference, action } = await request.json();
    if (!reference || !["success", "fail"].includes(action)) {
      return fail("Provide a reference and action (success | fail)", 422);
    }

    const order = queryOne<{ id: number; reference: string; payment_status: string; total: number }>(
      "SELECT id, reference, payment_status, total FROM orders WHERE reference = ?",
      [String(reference)],
    );
    if (!order) return fail("Order not found", 404);
    if (order.payment_status === "PAID") return ok({ ok: true, status: "PAID", message: "Already paid" });

    if (action === "success") {
      markOrderPaid(order.reference, `SIM-${Date.now()}`, "Sandbox payment approved by customer", "hubtel-sandbox");
      execute("UPDATE payments SET message = 'Approved in sandbox simulator' WHERE order_id = ?", [order.id]);
      return ok({ ok: true, status: "PAID", redirect: `/orders/${order.reference}?paid=1` });
    }

    markOrderFailed(order.reference, "Sandbox payment declined by customer");
    return ok({ ok: true, status: "FAILED", redirect: `/pay/${order.reference}?failed=1` });
  } catch (error) {
    return handleError(error);
  }
}
