import { query, queryOne, execute } from "@/lib/db";

export interface SettingRow {
  key: string;
  value: string;
  is_secret: number;
  updated_at: string;
}

export function getAllSettings(): Record<string, string> {
  const rows = query<SettingRow>("SELECT key, value FROM settings");
  return Object.fromEntries(rows.map((row) => [row.key, row.value ?? ""]));
}

export function getSetting(key: string, fallback = ""): string {
  const row = queryOne<{ value: string }>("SELECT value FROM settings WHERE key = ?", [key]);
  return row?.value?.trim() ? row.value : fallback;
}

export function getSettingNumber(key: string, fallback: number): number {
  const raw = getSetting(key);
  const parsed = Number(raw);
  return Number.isFinite(parsed) && raw !== "" ? parsed : fallback;
}

export function setSetting(key: string, value: string, isSecret = false) {
  execute(
    `INSERT INTO settings (key, value, is_secret, updated_at) VALUES (?, ?, ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, is_secret = excluded.is_secret, updated_at = datetime('now')`,
    [key, value, isSecret ? 1 : 0],
  );
}

export function setSettings(entries: Array<{ key: string; value: string; isSecret?: boolean }>) {
  for (const entry of entries) setSetting(entry.key, entry.value, entry.isSecret ?? false);
}

/** Mask a secret for display in the admin console: keeps the last 4 characters. */
export function maskSecret(value: string | null | undefined) {
  if (!value) return "";
  if (value.length <= 4) return "••••";
  return `••••••••${value.slice(-4)}`;
}

// ── Storefront config ──────────────────────────────────────────────────────

export interface StoreConfig {
  storeName: string;
  tagline: string;
  supportEmail: string;
  supportPhone: string;
  whatsapp: string;
  address: string;
  announcement: string;
  storeHours: string;
  vatRate: number;
  freeShippingThreshold: number;
  standardFee: number;
  expressFee: number;
}

export function getStoreConfig(): StoreConfig {
  const s = getAllSettings();
  return {
    storeName: s.store_name || "Morgan Deals",
    tagline: s.store_tagline || "Ghana's smartest place to shop",
    supportEmail: s.support_email || "support@morgandeals.com",
    supportPhone: s.support_phone || "+233 24 000 0000",
    whatsapp: s.whatsapp || "+233 24 000 0000",
    address: s.store_address || "Adum, Kejetia Road, Kumasi",
    announcement: s.announcement || "",
    storeHours: s.store_hours || "Mon – Sat, 8:00am – 8:00pm",
    vatRate: Number(s.vat_rate ?? 0) || 0,
    freeShippingThreshold: Number(s.free_shipping_threshold ?? 500) || 0,
    standardFee: Number(s.standard_delivery_fee ?? 25) || 0,
    expressFee: Number(s.express_delivery_fee ?? 45) || 0,
  };
}

// ── Payment (Hubtel) config ───────────────────────────────────────────────

export interface HubtelConfig {
  clientId: string;
  clientSecret: string;
  merchantAccount: string;
  /** Account used for payouts / refunds, when the merchant has one provisioned. */
  disbursementAccount: string;
  baseUrl: string;
  checkoutBaseUrl: string;
  statusBaseUrl: string;
  callbackUrl: string;
  configured: boolean;
  /** Credentials look like test keys ("sk_test_…", sandbox host, …). */
  environment: "test" | "live" | null;
  /** When true the in-app simulator is used even with credentials present. */
  forceSimulator: boolean;
  /** Credentials supplied through environment variables (they win over the database). */
  fromEnv: boolean;
  mode: "live" | "sandbox-simulation";
}

export function getHubtelConfig(): HubtelConfig {
  const s = getAllSettings();
  const pick = (envKey: string, settingKey: string) =>
    (process.env[envKey] || s[settingKey] || "").trim();

  const clientId = pick("HUBTEL_CLIENT_ID", "hubtel_client_id");
  const clientSecret = pick("HUBTEL_CLIENT_SECRET", "hubtel_client_secret");
  const merchantAccount = pick("HUBTEL_MERCHANT_ACCOUNT", "hubtel_merchant_account");
  const disbursementAccount = pick("HUBTEL_DISBURSEMENT_ACCOUNT", "hubtel_disbursement_account");
  const configured = Boolean(clientId && clientSecret && merchantAccount);

  // Test keys → default every host to its sandbox counterpart.
  const looksTest =
    /^sk_test/i.test(clientSecret) ||
    /^test/i.test(clientId) ||
    /sandbox|developers\.hubtel/i.test(pick("HUBTEL_BASE_URL", "hubtel_base_url"));

  const environment: HubtelConfig["environment"] = !configured ? null : looksTest ? "test" : "live";

  const baseUrl =
    pick("HUBTEL_BASE_URL", "hubtel_base_url") ||
    (looksTest ? "https://rmp.sandbox.hubtel.com" : "https://rmp.hubtel.com");
  const checkoutBaseUrl = pick("HUBTEL_CHECKOUT_BASE_URL", "hubtel_checkout_base_url") || "https://payproxyapi.hubtel.com";
  const statusBaseUrl = pick("HUBTEL_STATUS_BASE_URL", "hubtel_status_base_url") || "https://api-txnstatus.hubtel.com";
  const callbackUrl =
    pick("HUBTEL_CALLBACK_URL", "hubtel_callback_url") ||
    `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/api/payments/hubtel/callback`;

  const forceSimulator = pick("HUBTEL_FORCE_SIMULATOR", "hubtel_force_simulator") === "true";

  return {
    clientId,
    clientSecret,
    merchantAccount,
    disbursementAccount,
    baseUrl,
    checkoutBaseUrl,
    statusBaseUrl,
    callbackUrl,
    configured,
    environment,
    forceSimulator,
    fromEnv: Boolean(process.env.HUBTEL_CLIENT_ID || process.env.HUBTEL_CLIENT_SECRET || process.env.HUBTEL_MERCHANT_ACCOUNT),
    mode: configured && !forceSimulator ? "live" : "sandbox-simulation",
  };
}

// ── Delivery (Ako) config ─────────────────────────────────────────────────

export interface AkoConfig {
  apiKey: string;
  apiSecret: string;
  baseUrl: string;
  webhookSecret: string;
  configured: boolean;
  /** "ak_test_…" keys are Ako's sandbox credentials. */
  environment: "test" | "live" | null;
  /** Credentials supplied through environment variables (they win over the database). */
  fromEnv: boolean;
  mode: "live" | "sandbox-simulation";
}

export function getAkoConfig(): AkoConfig {
  const s = getAllSettings();
  const apiKey = (process.env.AKO_API_KEY || s.ako_api_key || "").trim();
  const apiSecret = (process.env.AKO_API_SECRET || s.ako_api_secret || "").trim();
  const baseUrl = (process.env.AKO_BASE_URL || s.ako_base_url || "https://api.ako.africa/v1").trim();
  const webhookSecret = (process.env.AKO_WEBHOOK_SECRET || s.ako_webhook_secret || "").trim();
  const configured = Boolean(apiKey);
  return {
    apiKey,
    apiSecret,
    baseUrl,
    webhookSecret,
    configured,
    environment: !configured ? null : /^ak_test/i.test(apiKey) ? "test" : "live",
    fromEnv: Boolean(process.env.AKO_API_KEY || process.env.AKO_API_SECRET),
    mode: configured ? "live" : "sandbox-simulation",
  };
}
