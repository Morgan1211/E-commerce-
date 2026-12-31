import { getHubtelConfig, type HubtelConfig } from "@/lib/settings";
import { randomId } from "@/lib/utils";
import type {
  InitiatePaymentInput,
  InitiatePaymentResult,
  PaymentProvider,
  VerifyPaymentResult,
} from "./types";

/**
 * Hubtel Payment Gateway adapter.
 *
 * Two operating modes:
 *  - `live`               credentials configured → real calls to Hubtel (sandbox or production base URL).
 *  - `sandbox-simulation` no credentials yet      → deterministic in-app checkout so the full
 *                                                   order lifecycle can be demoed end to end.
 *
 * Docs: https://developers.hubtel.com/docs
 */

const CHANNEL_MAP: Record<string, string> = {
  "mtn-momo": "mtn-gh",
  "telecel-cash": "vodafone-gh",
  "at-money": "airteltigo-gh",
  card: "card",
};

function authHeader(config: HubtelConfig) {
  const token = Buffer.from(`${config.clientId}:${config.clientSecret}`).toString("base64");
  return `Basic ${token}`;
}

function normalisePhone(phone: string) {
  const digits = phone.replace(/[^\d]/g, "");
  if (digits.startsWith("233")) return digits;
  if (digits.startsWith("0")) return `233${digits.slice(1)}`;
  return digits;
}

async function postJson(url: string, body: unknown, config: HubtelConfig, timeoutMs = 20000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: authHeader(config),
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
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

export function createHubtelProvider(): PaymentProvider {
  const config = getHubtelConfig();
  const mode = config.mode;

  return {
    id: "hubtel",
    label: "Hubtel",
    mode,

    async initiate(input: InitiatePaymentInput): Promise<InitiatePaymentResult> {
      if (!config.configured) {
        // ── Simulation mode ────────────────────────────────────────────────
        return {
          ok: true,
          provider: "hubtel",
          mode: "sandbox-simulation",
          providerReference: `SIM-${randomId("HUB")}`,
          checkoutUrl: null,
          status: "PENDING",
          message:
            "Sandbox simulation active. Add your Hubtel Client ID, Secret and Merchant Account in Admin → Integrations to take real payments.",
          raw: { simulated: true, channel: input.channel },
        };
      }

      // ── Live / Hubtel sandbox ────────────────────────────────────────────
      try {
        const isCard = input.channel === "card";
        const endpoint = isCard
          ? `${config.baseUrl}/merchantaccount/merchants/${encodeURIComponent(config.merchantAccount)}/receive/checkout_redirect`
          : `${config.baseUrl}/merchantaccount/merchants/${encodeURIComponent(config.merchantAccount)}/receive/mobilemoney`;

        const payload = isCard
          ? {
              totalAmount: input.amount,
              description: input.description,
              callbackUrl: input.callbackUrl,
              returnUrl: input.returnUrl,
              cancellationUrl: input.returnUrl,
              merchantAccountNumber: config.merchantAccount,
              clientReference: input.clientReference,
              payeeName: input.customer.name,
              payeeMobileNumber: normalisePhone(input.customer.phone),
              payeeEmail: input.customer.email,
            }
          : {
              CustomerName: input.customer.name,
              CustomerMsisdn: normalisePhone(input.customer.phone),
              CustomerEmail: input.customer.email,
              Channel: CHANNEL_MAP[input.channel] ?? "mtn-gh",
              Amount: input.amount,
              PrimaryCallbackUrl: input.callbackUrl,
              Description: input.description,
              ClientReference: input.clientReference,
              Fees: 0,
            };

        const result = await postJson(endpoint, payload, config);
        const data = result.json as Record<string, unknown> | null;
        const responseCode = String(data?.responseCode ?? data?.ResponseCode ?? "");
        const status = String(data?.status ?? data?.Status ?? "").toLowerCase();
        const message = String(data?.message ?? data?.Message ?? "Hubtel request submitted");

        // Hubtel returns 0000 for accepted requests.
        const accepted = result.ok && (responseCode === "0000" || status === "success" || status === "pending");
        const checkoutUrl =
          typeof data?.data === "string"
            ? (data.data as string)
            : typeof data?.checkoutUrl === "string"
              ? (data.checkoutUrl as string)
              : null;

        return {
          ok: accepted,
          provider: "hubtel",
          mode: "live",
          providerReference:
            (data?.transactionId as string) ??
            (data?.TransactionId as string) ??
            (data?.clientReference as string) ??
            input.clientReference,
          checkoutUrl,
          status: accepted ? (isCard ? "PENDING" : "PENDING") : "FAILED",
          message,
          raw: data,
        };
      } catch (error) {
        return {
          ok: false,
          provider: "hubtel",
          mode: "live",
          providerReference: null,
          checkoutUrl: null,
          status: "FAILED",
          message: error instanceof Error ? `Hubtel request failed: ${error.message}` : "Hubtel request failed",
        };
      }
    },

    async verify(providerReference: string): Promise<VerifyPaymentResult> {
      if (!config.configured) {
        return {
          ok: true,
          status: "PENDING",
          providerReference,
          amount: null,
          message: "Simulation mode — confirm the payment from the sandbox checkout screen.",
        };
      }

      try {
        const url = `${config.baseUrl}/merchantaccount/merchants/${encodeURIComponent(
          config.merchantAccount,
        )}/transactions/status?clientReference=${encodeURIComponent(providerReference)}`;
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 15000);
        const response = await fetch(url, {
          headers: { Authorization: authHeader(config), Accept: "application/json" },
          signal: controller.signal,
          cache: "no-store",
        });
        clearTimeout(timer);
        const data = (await response.json()) as Record<string, unknown>;
        const status = String(data?.status ?? "").toLowerCase();
        const mapped = status === "success" || status === "paid" ? "SUCCESS" : status === "failed" ? "FAILED" : "PENDING";
        return {
          ok: response.ok,
          status: mapped,
          providerReference,
          amount: typeof data?.amount === "number" ? (data.amount as number) : null,
          message: String(data?.message ?? "Status retrieved"),
          raw: data,
        };
      } catch (error) {
        return {
          ok: false,
          status: "PENDING",
          providerReference,
          amount: null,
          message: error instanceof Error ? error.message : "Unable to verify payment",
        };
      }
    },
  };
}

/** Maps a Hubtel callback payload into our internal payment status. */
export function mapHubtelCallback(payload: Record<string, unknown>) {
  const rawStatus = String(payload.Status ?? payload.status ?? "").toLowerCase();
  const responseCode = String(payload.ResponseCode ?? payload.responseCode ?? "");
  const success = rawStatus === "success" || rawStatus === "paid" || responseCode === "0000";
  const failed = rawStatus === "failed" || rawStatus === "cancelled" || rawStatus === "declined";
  return {
    status: (success ? "SUCCESS" : failed ? "FAILED" : "PENDING") as "SUCCESS" | "FAILED" | "PENDING",
    clientReference: String(payload.ClientReference ?? payload.clientReference ?? payload.Data ?? ""),
    providerReference: String(
      payload.TransactionId ?? payload.transactionId ?? payload.ExternalTransactionId ?? "",
    ),
    amount: Number(payload.Amount ?? payload.amount ?? 0) || null,
    channel: String(payload.PaymentMethod ?? payload.Channel ?? payload.ChannelType ?? "unknown"),
    message: String(payload.Description ?? payload.Message ?? payload.status ?? ""),
  };
}
