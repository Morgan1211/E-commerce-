import { execute, queryOne } from "@/lib/db";
import { verifyAkoSignature } from "@/lib/delivery/ako";
import { ok } from "@/lib/api";
import { setOrderStatus } from "@/lib/services/orders";
import type { DeliveryStatus, OrderStatus } from "@/lib/types";

const STATUS_MAP: Record<string, { delivery: DeliveryStatus; order: OrderStatus | null }> = {
  assigned: { delivery: "ASSIGNED", order: "AWAITING_PICKUP" },
  accepted: { delivery: "ASSIGNED", order: "AWAITING_PICKUP" },
  picked_up: { delivery: "PICKED_UP", order: "DISPATCHED" },
  pickedup: { delivery: "PICKED_UP", order: "DISPATCHED" },
  in_transit: { delivery: "IN_TRANSIT", order: "IN_TRANSIT" },
  arrived: { delivery: "IN_TRANSIT", order: "IN_TRANSIT" },
  delivered: { delivery: "DELIVERED", order: "DELIVERED" },
  completed: { delivery: "DELIVERED", order: "DELIVERED" },
  failed: { delivery: "FAILED", order: null },
  cancelled: { delivery: "CANCELLED", order: null },
};

/**
 * Ako delivery webhook — rider status updates land here.
 * Secure it by setting AKO_WEBHOOK_SECRET and sending `x-ako-signature`
 * (HMAC-SHA256 of the raw body) from the Ako dashboard.
 */
export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get("x-ako-signature");

  if (!verifyAkoSignature(raw, signature)) {
    return new Response(JSON.stringify({ error: "Invalid signature" }), { status: 401 });
  }

  try {
    const payload = JSON.parse(raw || "{}") as Record<string, unknown>;
    const providerReference = String(payload.delivery_id ?? payload.id ?? payload.reference ?? "");
    const rawStatus = String(payload.status ?? "").toLowerCase();
    const mapped = STATUS_MAP[rawStatus];

    const rider = (payload.rider ?? {}) as Record<string, unknown>;

    let delivery = providerReference
      ? queryOne<{ id: number; order_id: number }>(
          "SELECT id, order_id FROM deliveries WHERE provider_reference = ?",
          [providerReference],
        )
      : null;

    if (!delivery && payload.order_reference) {
      delivery = queryOne<{ id: number; order_id: number }>(
        `SELECT d.id, d.order_id FROM deliveries d JOIN orders o ON o.id = d.order_id WHERE o.reference = ?`,
        [String(payload.order_reference)],
      );
    }

    if (!delivery) return ok({ received: true, note: "Delivery not found" });

    if (mapped) {
      execute(
        `UPDATE deliveries SET status = ?, rider_name = COALESCE(?, rider_name), rider_phone = COALESCE(?, rider_phone),
          vehicle = COALESCE(?, vehicle), updated_at = datetime('now') WHERE id = ?`,
        [
          mapped.delivery,
          (rider.name as string) ?? null,
          (rider.phone as string) ?? null,
          (rider.vehicle as string) ?? null,
          delivery.id,
        ],
      );
      execute("INSERT INTO delivery_events (delivery_id, status, note) VALUES (?, ?, ?)", [
        delivery.id,
        mapped.delivery,
        String(payload.message ?? `Ako status: ${rawStatus}`),
      ]);

      if (mapped.order) {
        setOrderStatus(
          delivery.order_id,
          mapped.order,
          String(payload.message ?? `Delivery update from Ako: ${rawStatus.replace(/_/g, " ")}`),
          "ako",
        );
      }
    }

    return ok({ received: true });
  } catch (error) {
    console.error("[ako-webhook]", error);
    return ok({ received: true });
  }
}

export async function GET() {
  return ok({ ok: true, endpoint: "Ako delivery webhook", method: "POST" });
}
