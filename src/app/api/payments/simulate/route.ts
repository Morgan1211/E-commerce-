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

    const { reference, action } = await request.json();
    if (!reference || !["success", "fail"].includes(action)) {
      return fail("Provide a reference and action (success | fail)", 422);
    }

    const order = queryOne<{ id: number; reference: string; payment_status: string; total: number }>(
      "SELECT id, reference, payment_status, total FROM orders WHERE reference = ?",
      [String(reference)],
    );
    if (!order) return fail("Order not found", 404);

    // Live Hubtel with a real checkout URL must be paid on Hubtel's own page.
    // Simulation stays available when the mode is off or the request fell back.
    const payment = queryOne<{ raw_response: string | null; checkout_url: string | null }>(
      "SELECT raw_response, checkout_url FROM payments WHERE order_id = ? ORDER BY id DESC LIMIT 1",
      [order.id],
    );
    const simulated = (() => {
      try {
        return Boolean(JSON.parse(payment?.raw_response ?? "{}").simulated);
      } catch {
        return false;
      }
    })();
    if (config.mode === "live" && !simulated && payment?.checkout_url) {
      return fail("This payment must be completed on Hubtel. Use “check status” instead.", 403);
    }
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
