import { getHubtelConfig, type HubtelConfig } from "@/lib/settings";
import { randomId } from "@/lib/utils";
import { isDown, isTransportError, markDown, markUp } from "@/lib/net/breaker";
import type {
  InitiatePaymentInput,
  InitiatePaymentResult,
  PaymentProvider,
  VerifyPaymentResult,
} from "./types";

/**
 * Hubtel Payment Gateway adapter.
 *
 * Operating modes
 *  - `live`               credentials configured → real HTTP calls to Hubtel
 *                         (sandbox hosts when the keys are test keys).
 *  - `sandbox-simulation` no credentials, `HUBTEL_FORCE_SIMULATOR=true`, or the
 *                         provider could not be reached → deterministic in-app
 *                         checkout so the order lifecycle is never blocked.
 *
 * Endpoint families (all overridable via env, see docs/INTEGRATIONS.md)
 *  - Hosted checkout  POST {HUBTEL_CHECKOUT_BASE_URL}/items/initiate
 *  - Mobile money     POST {HUBTEL_BASE_URL}/v2/merchantaccount/merchants/{acc}/receive/mobilemoney
 *  - Transaction      GET  {HUBTEL_STATUS_BASE_URL}/transactions/{acc}/status?clientReference=
 *  - Disbursement     POST {HUBTEL_BASE_URL}/v2/merchantaccount/merchants/{disbursement}/disburse/mobilemoney
 *
 * Docs: https://developers.hubtel.com/docs
 */

const CHANNEL_MAP: Record<string, string> = {
  "mtn-momo": "mtn-gh",
  "telecel-cash": "vodafone-gh",
  "at-money": "airteltigo-gh",
  card: "card",
};

/** Hubtel is not in the request path of the page load, but never let it hang. */
const REQUEST_TIMEOUT_MS = 4500;

function authHeader(config: HubtelConfig) {
  const token = Buffer.from(`${config.clientId}:${config.clientSecret}`).toString("base64");
  return `Basic ${token}`;
}

function normalisePhone(phone: string) {
  const digits = phone.replace(/[^\d]/g, "");
  if (digits.startsWith("233")) return digits;
  if (digits.startsWith("0")) return `233${digits.slice(1)}`;
  if (digits.length === 9) return `233${digits}`;
  return digits;
}

async function readJson(response: Response) {
  const text = await response.text();
  try {
    return (text ? JSON.parse(text) : null) as Record<string, unknown> | null;
  } catch {
    return { raw: text } as Record<string, unknown>;
  }
}

async function call(
  method: "GET" | "POST",
  url: string,
  config: HubtelConfig,
  body?: unknown,
  timeoutMs = REQUEST_TIMEOUT_MS,
) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method,
      headers: {
        Authorization: authHeader(config),
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
      cache: "no-store",
    });
    return { ok: response.ok, status: response.status, json: await readJson(response) };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Deterministic stand-in used whenever Hubtel cannot be reached. The payment row
 * records `simulated: true` so the checkout screen can offer the approve/decline
 * controls instead of dead-ending the customer.
 */
function simulate(input: InitiatePaymentInput, reason: string, raw: Record<string, unknown> = {}): InitiatePaymentResult {
  return {
    ok: true,
    simulated: true,
    provider: "hubtel",
    mode: "sandbox-simulation",
    providerReference: `SIM-${randomId("HUB")}`,
    checkoutUrl: null,
    status: "PENDING",
    message: reason,
    raw: { simulated: true, fallback: true, channel: input.channel, ...raw },
  };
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
        return simulate(
          input,
          "Sandbox simulation active — add your Hubtel Client ID, Secret and Merchant Account in Admin → Integrations to take real payments.",
        );
      }

      if (config.forceSimulator) {
        return simulate(
          input,
          "Hubtel credentials are saved but the simulator is forced on (HUBTEL_FORCE_SIMULATOR). Turn it off in Admin → Integrations to send real requests.",
        );
      }

      const isCard = input.channel === "card";
      const endpoint = isCard
        ? `${config.checkoutBaseUrl}/items/initiate`
        : `${config.baseUrl}/v2/merchantaccount/merchants/${encodeURIComponent(config.merchantAccount)}/receive/mobilemoney`;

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

      const breakerKey = `hubtel:${config.baseUrl}`;
      const down = isDown(breakerKey);
      if (down) {
        return simulate(
          input,
          `Hubtel could not be reached recently (${down.message}). Simulator active — retrying automatically in ${Math.ceil(
            down.retryInMs / 1000,
          )}s.`,
        );
      }

      try {
        const result = await call("POST", endpoint, config, payload);
        markUp(breakerKey);
        const data = result.json ?? {};
        const nested = (data.data ?? {}) as Record<string, unknown>;
        const responseCode = String(data.responseCode ?? data.ResponseCode ?? "");
        const statusText = String(data.status ?? data.Status ?? "").toLowerCase();
        const message = String(data.message ?? data.Message ?? "Hubtel request submitted");

        const accepted =
          result.ok && (responseCode === "0000" || responseCode === "0001" || statusText === "success" || statusText === "pending");

        // Hosted checkout returns { data: { checkoutUrl } }; RMP returns { data: "url" }.
        const checkoutUrl =
          typeof data.data === "string"
            ? data.data
            : typeof data.checkoutUrl === "string"
              ? data.checkoutUrl
              : typeof nested.checkoutUrl === "string"
                ? nested.checkoutUrl
                : typeof nested.checkout_url === "string"
                  ? (nested.checkout_url as string)
                  : null;

        if (!accepted) {
          const reason = `Hubtel rejected the request (${responseCode || result.status}): ${message}`;
          // Misconfigured keys / rejected payloads still fall back so the demo keeps working,
          // but the failure is recorded verbatim on the payment row.
          return simulate(input, `${reason}. Falling back to the sandbox simulator.`, { httpStatus: result.status, response: data });
        }

        return {
          ok: true,
          simulated: false,
          provider: "hubtel",
          mode: "live",
          providerReference:
            (nested.checkoutId as string) ??
            (data.transactionId as string) ??
            (data.TransactionId as string) ??
            (data.clientReference as string) ??
            input.clientReference,
          checkoutUrl,
          status: "PENDING",
          message,
          raw: { httpStatus: result.status, response: data },
        };
      } catch (error) {
        const detail = isTransportError(error)
          ? `Hubtel did not respond within ${REQUEST_TIMEOUT_MS / 1000}s`
          : error instanceof Error
            ? error.message
            : "Hubtel request failed";
        if (isTransportError(error)) markDown(breakerKey, detail);
        return simulate(input, `${detail}. Falling back to the sandbox simulator.`, { endpoint });
      }
    },

    async verify(providerReference: string): Promise<VerifyPaymentResult> {
      if (!config.configured || config.forceSimulator) {
        return {
          ok: true,
          status: "PENDING",
          providerReference,
          amount: null,
          message: "Simulation mode — confirm the payment from the sandbox checkout screen.",
        };
      }

      const breakerKey = `hubtel:${config.baseUrl}`;
      const down = isDown(breakerKey);
      if (down) {
        return {
          ok: false,
          status: "PENDING",
          providerReference,
          amount: null,
          message: `Hubtel is unreachable — ${down.message}.`,
        };
      }

      try {
        const url = `${config.statusBaseUrl}/transactions/${encodeURIComponent(
          config.merchantAccount,
        )}/status?clientReference=${encodeURIComponent(providerReference)}`;
        const result = await call("GET", url, config);
        markUp(breakerKey);
        const data = result.json ?? {};
        const nested = (data.data ?? {}) as Record<string, unknown>;
        const rawStatus = String(data.status ?? nested.status ?? "").toLowerCase();
        const mapped =
          rawStatus === "success" || rawStatus === "paid" || rawStatus === "completed"
            ? "SUCCESS"
            : rawStatus === "failed" || rawStatus === "cancelled" || rawStatus === "declined"
              ? "FAILED"
              : "PENDING";
        return {
          ok: result.ok,
          status: mapped,
          providerReference,
          amount: typeof data.amount === "number" ? data.amount : null,
          message: String(data.message ?? "Status retrieved"),
          raw: data,
        };
      } catch (error) {
        if (isTransportError(error)) markDown(breakerKey, "status endpoint unreachable");
        return {
          ok: false,
          status: "PENDING",
          providerReference,
          amount: null,
          message: isTransportError(error)
            ? "Hubtel could not be reached to confirm this payment. Try again in a moment."
            : error instanceof Error
              ? error.message
              : "Unable to verify payment",
        };
      }
    },
  };
}

/**
 * Sends money back to the customer's mobile wallet from the disbursement account.
 * Used by admin refunds when `HUBTEL_DISBURSEMENT_ACCOUNT` is provisioned.
 */
export async function disburseViaHubtel(input: {
  amount: number;
  phone: string;
  reference: string;
  description: string;
}): Promise<{ ok: boolean; simulated: boolean; providerReference: string | null; message: string }> {
  const config = getHubtelConfig();

  if (!config.configured || config.forceSimulator) {
    return {
      ok: true,
      simulated: true,
      providerReference: `SIM-RFND-${randomId("HUB")}`,
      message: "Refund recorded in the sandbox simulator (no live disbursement made).",
    };
  }

  if (!config.disbursementAccount) {
    return {
      ok: false,
      simulated: false,
      providerReference: null,
      message:
        "No Hubtel disbursement account configured — add it in Admin → Integrations to send live refunds.",
    };
  }

  const url = `${config.baseUrl}/v2/merchantaccount/merchants/${encodeURIComponent(
    config.disbursementAccount,
  )}/disburse/mobilemoney`;
  const payeeName = "Morgan Deals Refund";

  const breakerKey = `hubtel:${config.baseUrl}`;
  const down = isDown(breakerKey);
  if (down) {
    return {
      ok: false,
      simulated: false,
      providerReference: null,
      message: `Hubtel is unreachable (${down.message}). Retry in ${Math.ceil(down.retryInMs / 1000)}s.`,
    };
  }

  try {
    const result = await call(
      "POST",
      url,
      config,
      {
        CustomerName: payeeName,
        CustomerMsisdn: normalisePhone(input.phone),
        CustomerEmail: "",
        Channel: "mtn-gh",
        Amount: input.amount,
        PrimaryCallbackUrl: config.callbackUrl,
        Description: input.description,
        ClientReference: input.reference,
      },
      REQUEST_TIMEOUT_MS,
    );
    const data = result.json ?? {};
    const responseCode = String(data.responseCode ?? data.ResponseCode ?? "");
    const ok = result.ok && (responseCode === "0000" || responseCode === "0001");
    return {
      ok,
      simulated: false,
      providerReference: (data.transactionId as string) ?? (data.TransactionId as string) ?? null,
      message: String(data.message ?? data.Message ?? (ok ? "Refund sent" : "Refund failed")),
    };
  } catch (error) {
    return {
      ok: false,
      simulated: false,
      providerReference: null,
      message:
        error instanceof Error
          ? error.name === "AbortError"
            ? "Hubtel disbursement timed out"
            : error.message
          : "Hubtel disbursement failed",
    };
  }
}

/** Maps a Hubtel callback payload into our internal payment status. */
export function mapHubtelCallback(payload: Record<string, unknown>) {
  const nested = (payload.Data ?? payload.data ?? {}) as Record<string, unknown>;
  const rawStatus = String(payload.Status ?? payload.status ?? nested.status ?? "").toLowerCase();
  const responseCode = String(payload.ResponseCode ?? payload.responseCode ?? "");
  const success = rawStatus === "success" || rawStatus === "paid" || responseCode === "0000";
  const failed = rawStatus === "failed" || rawStatus === "cancelled" || rawStatus === "declined";
  return {
    status: (success ? "SUCCESS" : failed ? "FAILED" : "PENDING") as "SUCCESS" | "FAILED" | "PENDING",
    clientReference: String(
      payload.ClientReference ??
        payload.clientReference ??
        nested.clientReference ??
        payload.Data ??
        payload.data ??
        "",
    ),
    providerReference: String(
      payload.TransactionId ??
        payload.transactionId ??
        payload.ExternalTransactionId ??
        nested.transactionId ??
        "",
    ),
    amount: Number(payload.Amount ?? payload.amount ?? nested.amount ?? 0) || null,
    channel: String(payload.PaymentMethod ?? payload.Channel ?? payload.ChannelType ?? "unknown"),
    message: String(payload.Description ?? payload.Message ?? nested.message ?? ""),
  };
}
