import { getDeliveryQuote } from "@/lib/delivery/ako";
import { getStoreConfig } from "@/lib/settings";
import { deliveryFeeFor, type DeliveryMethod } from "@/lib/services/pricing";
import { handleError, ok } from "@/lib/api";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const city = String(body.city ?? "Kumasi");
    const region = String(body.region ?? "Ashanti");
    const service = body.service === "express" ? "express" : "standard";
    const subtotal = Number(body.subtotal ?? 0);
    const config = getStoreConfig();

    const quote = await getDeliveryQuote({
      pickup: { address: config.address },
      dropoff: { address: String(body.address ?? city), city, region },
      service,
      weightKg: Number(body.weightKg ?? 1),
    });

    const storefrontFee = deliveryFeeFor(service as DeliveryMethod, subtotal);

    return ok({
      ok: quote.ok,
      fee: storefrontFee,
      courierQuote: quote.fee,
      etaMinutes: quote.etaMinutes,
      distanceKm: quote.distanceKm,
      mode: quote.mode,
      quoteId: quote.quoteId,
      service,
      message: quote.message,
    });
  } catch (error) {
    return handleError(error);
  }
}
