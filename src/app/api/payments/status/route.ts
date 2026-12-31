import { queryOne, execute } from "@/lib/db";
import { createPaymentProvider } from "@/lib/payments";
import { markOrderPaid, markOrderFailed } from "@/lib/services/orders";
import { handleError, ok, fail } from "@/lib/api";

export async function POST(request: Request) {
  try {
    const { reference } = await request.json();
    if (!reference) return fail("Order reference is required", 422);

    const order = queryOne<{ id: number; reference: string; payment_status: string; status: string }>(
      "SELECT id, reference, payment_status, status FROM orders WHERE reference = ?",
      [String(reference)],
    );
    if (!order) return fail("Order not found", 404);
    if (order.payment_status === "PAID") return ok({ status: "PAID", paid: true });

    const payment = queryOne<{ provider_reference: string | null; client_reference: string }>(
      "SELECT provider_reference, client_reference FROM payments WHERE order_id = ? ORDER BY id DESC LIMIT 1",
      [order.id],
    );
    if (!payment) return ok({ status: "PENDING", paid: false, message: "No payment attempt found" });

    const provider = createPaymentProvider();
    const result = await provider.verify(payment.provider_reference ?? payment.client_reference);

    execute("UPDATE payments SET message = ?, raw_response = ? WHERE order_id = ? AND status = 'PENDING'", [
      result.message,
      JSON.stringify(result.raw ?? {}),
      order.id,
    ]);

    if (result.status === "SUCCESS") {
      markOrderPaid(order.reference, result.providerReference, result.message || "Payment confirmed with Hubtel");
      return ok({ status: "PAID", paid: true, message: result.message });
    }
    if (result.status === "FAILED") {
      markOrderFailed(order.reference, result.message || "Payment failed");
      return ok({ status: "FAILED", paid: false, message: result.message });
    }
    return ok({ status: "PENDING", paid: false, message: result.message });
  } catch (error) {
    return handleError(error);
  }
}
