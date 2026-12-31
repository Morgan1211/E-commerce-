import { queryOne } from "@/lib/db";
import { mapHubtelCallback } from "@/lib/payments/hubtel";
import { markOrderFailed, markOrderPaid } from "@/lib/services/orders";
import { ok } from "@/lib/api";

/**
 * Hubtel payment callback (server-to-server webhook).
 * Hubtel posts JSON or form-encoded payloads. Configure this URL in the
 * Hubtel dashboard as the "Primary Callback URL".
 */
export async function POST(request: Request) {
  try {
    const contentType = request.headers.get("content-type") ?? "";
    let payload: Record<string, unknown> = {};

    if (contentType.includes("application/json")) {
      payload = (await request.json()) as Record<string, unknown>;
    } else {
      const form = await request.formData();
      payload = Object.fromEntries(Array.from(form.entries()).map(([key, value]) => [key, String(value)]));
    }

    const parsed = mapHubtelCallback(payload);
    if (!parsed.clientReference) {
      return ok({ received: true, note: "No client reference supplied" });
    }

    // Locate the payment by client reference, then by order reference.
    const payment = queryOne<{ order_id: number; provider_reference: string | null }>(
      "SELECT order_id, provider_reference FROM payments WHERE client_reference = ?",
      [parsed.clientReference],
    );

    let orderReference: string | null = null;
    if (payment) {
      const order = queryOne<{ reference: string }>("SELECT reference FROM orders WHERE id = ?", [payment.order_id]);
      orderReference = order?.reference ?? null;
    }
    if (!orderReference) {
      const direct = queryOne<{ reference: string }>("SELECT reference FROM orders WHERE reference = ?", [
        parsed.clientReference,
      ]);
      orderReference = direct?.reference ?? null;
    }

    if (!orderReference) {
      return ok({ received: true, note: "Unknown payment reference" });
    }

    if (parsed.status === "SUCCESS") {
      markOrderPaid(orderReference, parsed.providerReference || null, parsed.message || "Payment confirmed by Hubtel");
    } else if (parsed.status === "FAILED") {
      markOrderFailed(orderReference, parsed.message || "Payment declined by Hubtel");
    }

    return ok({ received: true, status: parsed.status });
  } catch (error) {
    console.error("[hubtel-callback]", error);
    // Always 200 so Hubtel does not retry forever on malformed payloads.
    return ok({ received: true });
  }
}

export async function GET() {
  return ok({ ok: true, endpoint: "Hubtel payment callback", method: "POST" });
}
