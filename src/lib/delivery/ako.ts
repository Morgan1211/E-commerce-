import { getAkoConfig } from "@/lib/settings";
import { randomId } from "@/lib/utils";
import type { DeliveryQuote, DeliveryQuoteInput, DispatchInput, DispatchResult } from "@/lib/payments/types";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Ako Delivery adapter — dispatches Morgan Deals orders to third-party riders.
 *
 * Live mode calls the Ako partner API described in `docs/INTEGRATIONS.md`.
 * Without credentials the adapter runs a deterministic simulation so the
 * dispatch → pickup → delivery lifecycle is fully demoable.
 */

const RIDER_POOL = [
  { name: "Kwesi Ampofo", phone: "+233 24 909 1122", vehicle: "Motorbike · GT 4821-24" },
  { name: "Fatima Abdulai", phone: "+233 20 808 3344", vehicle: "Motorbike · AS 7710-23" },
  { name: "Daniel Ofori", phone: "+233 27 707 5566", vehicle: "Motorbike · GR 2094-24" },
  { name: "Gifty Nyarko", phone: "+233 26 606 7788", vehicle: "Bicycle · Cargo box" },
  { name: "Selorm Agbeko", phone: "+233 24 505 9911", vehicle: "Motorbike · AS 3312-24" },
];

function hashString(value: string) {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function estimateDistanceKm(input: DeliveryQuoteInput) {
  const seed = hashString(`${input.dropoff.city}${input.dropoff.region}${input.pickup.address}`);
  const base = 4 + (seed % 210) / 10; // 4km – 25km
  return Math.round(base * 10) / 10;
}

function estimateFee(distanceKm: number, service: "standard" | "express") {
  const base = service === "express" ? 22 : 12;
  const perKm = service === "express" ? 4.5 : 3;
  return Math.round((base + distanceKm * perKm) * 100) / 100;
}

async function akoFetch(path: string, init: RequestInit, timeoutMs = 20000) {
  const config = getAkoConfig();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${config.baseUrl}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-Ako-Secret": config.apiSecret,
        ...(init.headers ?? {}),
      },
      signal: controller.signal,
      cache: "no-store",
    });
    const text = await response.text();
    let json: unknown = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = { raw: text };
    }
    return { ok: response.ok, status: response.status, json };
  } finally {
    clearTimeout(timer);
  }
}

export async function getDeliveryQuote(input: DeliveryQuoteInput): Promise<DeliveryQuote> {
  const config = getAkoConfig();
  const service = input.service ?? "standard";
  const distanceKm = estimateDistanceKm(input);

  if (!config.configured) {
    return {
      ok: true,
      quoteId: `AKO-SIM-${randomId("Q")}`,
      fee: estimateFee(distanceKm, service),
      currency: "GHS",
      etaMinutes: Math.round(distanceKm * (service === "express" ? 3.2 : 4.6) + (service === "express" ? 10 : 20)),
      distanceKm,
      service,
      mode: "sandbox-simulation",
      message: "Sandbox estimate. Connect your Ako API key for live rider pricing.",
    };
  }

  try {
    const { ok, json } = await akoFetch("/deliveries/quote", {
      method: "POST",
      body: JSON.stringify({
        pickup: { address: input.pickup.address, latitude: input.pickup.lat, longitude: input.pickup.lng },
        dropoff: {
          address: input.dropoff.address,
          city: input.dropoff.city,
          region: input.dropoff.region,
          latitude: input.dropoff.lat,
          longitude: input.dropoff.lng,
        },
        weight_kg: input.weightKg ?? 1,
        service,
      }),
    });
    const data = (json ?? {}) as Record<string, unknown>;
    return {
      ok,
      quoteId: (data.quote_id as string) ?? null,
      fee: Number(data.fee ?? data.amount ?? 0),
      currency: String(data.currency ?? "GHS"),
      etaMinutes: Number(data.eta_minutes ?? 0),
      distanceKm: Number(data.distance_km ?? distanceKm),
      service,
      mode: "live",
      message: String(data.message ?? (ok ? "Quote received" : "Unable to fetch quote")),
    };
  } catch (error) {
    return {
      ok: false,
      quoteId: null,
      fee: estimateFee(distanceKm, service),
      currency: "GHS",
      etaMinutes: 0,
      distanceKm,
      service,
      mode: "live",
      message: error instanceof Error ? error.message : "Ako quote failed",
    };
  }
}

export async function dispatchToAko(input: DispatchInput): Promise<DispatchResult> {
  const config = getAkoConfig();

  if (!config.configured) {
    const rider = RIDER_POOL[hashString(input.orderReference) % RIDER_POOL.length];
    return {
      ok: true,
      provider: "ako",
      mode: "sandbox-simulation",
      providerReference: `AKO-SIM-${randomId("D")}`,
      status: "ASSIGNED",
      riderName: rider.name,
      riderPhone: rider.phone,
      vehicle: rider.vehicle,
      trackingUrl: `https://track.ako.africa/sim/${input.orderReference.toLowerCase()}`,
      etaMinutes: 45,
      message: "Sandbox dispatch created. Rider assignment is simulated — add your Ako API key for live riders.",
      raw: { simulated: true, rider },
    };
  }

  try {
    const { ok, json } = await akoFetch("/deliveries", {
      method: "POST",
      body: JSON.stringify({
        reference: input.orderReference,
        pickup: { address: input.pickupAddress, contact_name: "Morgan Deals Fulfilment", contact_phone: "+233240000000" },
        dropoff: {
          address: input.dropoffAddress,
          contact_name: input.customer.name,
          contact_phone: input.customer.phone,
        },
        quote_id: input.quoteId ?? undefined,
        fee: input.fee,
        package_value: input.packageValue,
        notes: input.notes,
        callback_url: `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/api/webhooks/delivery/ako`,
      }),
    });
    const data = (json ?? {}) as Record<string, unknown>;
    const rider = (data.rider ?? {}) as Record<string, unknown>;
    return {
      ok,
      provider: "ako",
      mode: "live",
      providerReference: (data.delivery_id as string) ?? (data.id as string) ?? null,
      status: ok ? "ASSIGNED" : "FAILED",
      riderName: (rider.name as string) ?? null,
      riderPhone: (rider.phone as string) ?? null,
      vehicle: (rider.vehicle as string) ?? null,
      trackingUrl: (data.tracking_url as string) ?? null,
      etaMinutes: Number(data.eta_minutes ?? 0) || null,
      message: String(data.message ?? (ok ? "Rider assigned" : "Dispatch failed")),
      raw: data,
    };
  } catch (error) {
    return {
      ok: false,
      provider: "ako",
      mode: "live",
      providerReference: null,
      status: "FAILED",
      riderName: null,
      riderPhone: null,
      vehicle: null,
      trackingUrl: null,
      etaMinutes: null,
      message: error instanceof Error ? error.message : "Ako dispatch failed",
    };
  }
}

export async function trackAkoDelivery(providerReference: string) {
  const config = getAkoConfig();
  if (!config.configured) {
    return { ok: true, status: "IN_TRANSIT" as const, message: "Simulated tracking", raw: null };
  }
  try {
    const { ok, json } = await akoFetch(`/deliveries/${encodeURIComponent(providerReference)}`, { method: "GET" });
    const data = (json ?? {}) as Record<string, unknown>;
    return { ok, status: (data.status as string) ?? "PENDING", message: String(data.message ?? ""), raw: data };
  } catch (error) {
    return { ok: false, status: "PENDING" as const, message: error instanceof Error ? error.message : "Track failed", raw: null };
  }
}

export function verifyAkoSignature(rawBody: string, signature: string | null) {
  const config = getAkoConfig();

  // No secret configured: allowed in demo/sandbox, refused in production.
  if (!config.webhookSecret) return process.env.NODE_ENV !== "production";
  if (!signature) return false;

  const provided = signature.replace(/^sha256=/, "").trim().toLowerCase();
  const expected = createHmac("sha256", config.webhookSecret).update(rawBody).digest("hex");

  try {
    const a = Buffer.from(expected, "hex");
    const b = Buffer.from(provided, "hex");
    return a.length === b.length && timingSafeEqual(a, b);
  } catch {
    return false;
  }
}
