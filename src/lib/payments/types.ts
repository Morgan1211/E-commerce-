export type PaymentMode = "live" | "sandbox-simulation";

export interface InitiatePaymentInput {
  amount: number;
  currency: string;
  clientReference: string;
  description: string;
  channel: string;
  customer: { name: string; email: string; phone: string };
  callbackUrl: string;
  returnUrl: string;
}

export interface InitiatePaymentResult {
  ok: boolean;
  /** True when the request was served by the in-app simulator (no credentials, or the provider was unreachable). */
  simulated?: boolean;
  provider: string;
  mode: PaymentMode;
  providerReference: string | null;
  checkoutUrl: string | null;
  status: "PENDING" | "SUCCESS" | "FAILED";
  message: string;
  raw?: unknown;
}

export interface VerifyPaymentResult {
  ok: boolean;
  status: "PENDING" | "SUCCESS" | "FAILED";
  providerReference: string | null;
  amount: number | null;
  message: string;
  raw?: unknown;
}

export interface PaymentProvider {
  readonly id: string;
  readonly label: string;
  readonly mode: PaymentMode;
  initiate(input: InitiatePaymentInput): Promise<InitiatePaymentResult>;
  verify(providerReference: string): Promise<VerifyPaymentResult>;
}

export interface DeliveryQuoteInput {
  pickup: { address: string; lat?: number; lng?: number };
  dropoff: { address: string; city: string; region: string; lat?: number; lng?: number };
  weightKg?: number;
  service?: "standard" | "express";
}

export interface DeliveryQuote {
  ok: boolean;
  quoteId: string | null;
  fee: number;
  currency: string;
  etaMinutes: number;
  distanceKm: number;
  service: string;
  mode: PaymentMode;
  message?: string;
}

export interface DispatchInput {
  orderReference: string;
  pickupAddress: string;
  dropoffAddress: string;
  customer: { name: string; phone: string };
  quoteId?: string | null;
  fee: number;
  notes?: string;
  packageValue?: number;
}

export interface DispatchResult {
  ok: boolean;
  provider: string;
  mode: PaymentMode;
  providerReference: string | null;
  status: "PENDING" | "ASSIGNED" | "IN_TRANSIT" | "DELIVERED" | "FAILED";
  riderName: string | null;
  riderPhone: string | null;
  vehicle: string | null;
  trackingUrl: string | null;
  etaMinutes: number | null;
  message: string;
  raw?: unknown;
}
