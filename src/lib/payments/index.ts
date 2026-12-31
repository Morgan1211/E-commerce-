import { createHubtelProvider } from "./hubtel";
import type { PaymentProvider } from "./types";

/**
 * Single entry point for the active payment provider.
 *
 * `PAYMENT_PROVIDER` chooses the implementation (`hubtel` today). A new gateway
 * only needs to implement `PaymentProvider` and be added to the map below — the
 * checkout flow, payment panel and admin console never reference a provider by name.
 */
export function createPaymentProvider(): PaymentProvider {
  const id = (process.env.PAYMENT_PROVIDER ?? "hubtel").toLowerCase();

  switch (id) {
    case "hubtel":
      return createHubtelProvider();
    default:
      console.warn(`[payments] unknown provider "${id}" — falling back to Hubtel`);
      return createHubtelProvider();
  }
}

export type { PaymentProvider };
