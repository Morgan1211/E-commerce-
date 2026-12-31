"use client";

import { useActionState, useState } from "react";
import { CheckCircle2, Loader2, Plus, Save, ShieldCheck, TestTube2, XCircle } from "lucide-react";
import {
  saveCategoryAction,
  saveCouponAction,
  saveIntegrationsAction,
  saveStoreSettingsAction,
  testIntegrationAction,
  inviteTeamMemberAction,
  type ActionState,
} from "@/app/admin/actions";
import type { Category, Coupon } from "@/lib/types";

function Feedback({ state }: { state: ActionState }) {
  if (state.error)
    return (
      <p className="flex items-start gap-1.5 rounded-lg bg-rose-50 px-2.5 py-2 text-[11px] text-rose-700">
        <XCircle className="mt-0.5 h-3 w-3 shrink-0" /> {state.error}
      </p>
    );
  if (state.success)
    return (
      <p className="flex items-start gap-1.5 rounded-lg bg-mint-50 px-2.5 py-2 text-[11px] text-mint-700">
        <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0" /> {state.success}
      </p>
    );
  return null;
}

// ── Category form ───────────────────────────────────────────────────────────

export function CategoryForm({ category, onDone }: { category?: Category | null; onDone?: () => void }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(saveCategoryAction, {});
  if (state.success && onDone) onDone();

  return (
    <form action={formAction} className="space-y-3">
      {category?.id && <input type="hidden" name="id" value={category.id} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="cat-name">Name</label>
          <input id="cat-name" name="name" defaultValue={category?.name} className="input" required placeholder="Home Appliances" />
        </div>
        <div>
          <label className="label" htmlFor="cat-icon">Icon name</label>
          <input id="cat-icon" name="icon" defaultValue={category?.icon ?? ""} className="input" placeholder="Refrigerator" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="cat-image">Cover image URL</label>
        <input id="cat-image" name="image" defaultValue={category?.image_url ?? ""} className="input" placeholder="/images/categories/appliances.jpg" />
      </div>
      <div>
        <label className="label" htmlFor="cat-desc">Description</label>
        <input id="cat-desc" name="description" defaultValue={category?.description ?? ""} className="input" />
      </div>
      <div className="w-32">
        <label className="label" htmlFor="cat-sort">Sort order</label>
        <input id="cat-sort" name="sort" type="number" defaultValue={category?.sort_order ?? 0} className="input" />
      </div>
      <Feedback state={state} />
      <button type="submit" disabled={pending} className="btn btn-primary btn-md">
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        {category ? "Save category" : "Create category"}
      </button>
    </form>
  );
}

// ── Coupon form ─────────────────────────────────────────────────────────────

export function CouponForm() {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(saveCouponAction, {});
  const [type, setType] = useState<"PERCENT" | "FIXED" | "FREE_SHIPPING">("PERCENT");

  return (
    <form action={formAction} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="code">Code</label>
          <input id="code" name="code" className="input font-mono uppercase" required placeholder="MORGAN10" />
        </div>
        <div>
          <label className="label" htmlFor="type">Type</label>
          <select
            id="type"
            name="type"
            value={type}
            onChange={(event) => setType(event.target.value as typeof type)}
            className="input"
          >
            <option value="PERCENT">Percentage off</option>
            <option value="FIXED">Fixed amount off</option>
            <option value="FREE_SHIPPING">Free shipping</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="value">{type === "PERCENT" ? "Percent (%)" : "Amount (GH₵)"}</label>
          <input
            id="value"
            name="value"
            type="number"
            step="0.01"
            min="0"
            defaultValue={type === "FREE_SHIPPING" ? 0 : 10}
            className="input"
            disabled={type === "FREE_SHIPPING"}
          />
        </div>
        <div>
          <label className="label" htmlFor="minSubtotal">Minimum order (GH₵)</label>
          <input id="minSubtotal" name="minSubtotal" type="number" step="0.01" min="0" defaultValue={0} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="maxDiscount">Max discount (GH₵)</label>
          <input id="maxDiscount" name="maxDiscount" type="number" step="0.01" min="0" className="input" placeholder="Optional" />
        </div>
        <div>
          <label className="label" htmlFor="usageLimit">Usage limit</label>
          <input id="usageLimit" name="usageLimit" type="number" min="0" className="input" placeholder="Optional" />
        </div>
        <div>
          <label className="label" htmlFor="expiresAt">Expires</label>
          <input id="expiresAt" name="expiresAt" type="date" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="description">Description</label>
          <input id="description" name="description" className="input" placeholder="10% off your first order" />
        </div>
      </div>
      <Feedback state={state} />
      <button type="submit" disabled={pending} className="btn btn-primary btn-md">
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Save coupon
      </button>
    </form>
  );
}

// ── Integrations ────────────────────────────────────────────────────────────

export function IntegrationForm({
  hubtel,
  ako,
}: {
  hubtel: {
    clientId: string;
    merchantAccount: string;
    disbursementAccount: string;
    callbackUrl: string;
    baseUrl: string;
    checkoutBaseUrl: string;
    statusBaseUrl: string;
    mode: string;
    environment: string | null;
    hasSecret: boolean;
    forceSimulator: boolean;
    fromEnv: boolean;
  };
  ako: {
    /** Masked preview only — the raw key never leaves the server. */
    keyHint: string;
    baseUrl: string;
    mode: string;
    environment: string | null;
    hasSecret: boolean;
    fromEnv: boolean;
  };
}) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(saveIntegrationsAction, {});

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-3 lg:grid-cols-2">
        <section className="rounded-2xl border border-ink-100 bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-[13.5px] font-bold text-ink-900">Hubtel payments</h2>
              <p className="text-[11px] text-ink-400">Mobile money + card collections</p>
            </div>
            <div className="flex items-center gap-1.5">
              {hubtel.environment && (
                <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[9.5px] font-bold uppercase text-sky-700">
                  {hubtel.environment} keys
                </span>
              )}
              <span
                className={`rounded-full px-2 py-0.5 text-[9.5px] font-bold uppercase ${
                  hubtel.mode === "live" ? "bg-mint-50 text-mint-700" : "bg-amber-50 text-amber-700"
                }`}
              >
                {hubtel.mode === "live" ? "Live" : "Simulator"}
              </span>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {hubtel.fromEnv && (
              <p className="rounded-lg bg-sky-50 px-3 py-2 text-[10.5px] leading-4 text-sky-800">
                Loaded from <code>HUBTEL_*</code> environment variables, which override these fields. Remove them from
                the environment to manage the keys here.
              </p>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="hubtelClientId">API ID / Client ID</label>
                <input id="hubtelClientId" name="hubtelClientId" defaultValue={hubtel.clientId} className="input font-mono text-[12px]" placeholder="e.g. your API ID" />
              </div>
              <div>
                <label className="label" htmlFor="hubtelClientSecret">Secret key</label>
                <input
                  id="hubtelClientSecret"
                  name="hubtelClientSecret"
                  type="password"
                  autoComplete="new-password"
                  className="input font-mono text-[12px]"
                  placeholder={hubtel.hasSecret ? "•••••••• saved — leave blank to keep" : "sk_test_…"}
                />
              </div>
              <div>
                <label className="label" htmlFor="hubtelMerchantAccount">Collection account</label>
                <input id="hubtelMerchantAccount" name="hubtelMerchantAccount" defaultValue={hubtel.merchantAccount} className="input font-mono text-[12px]" placeholder="e.g. 2017294" />
              </div>
              <div>
                <label className="label" htmlFor="hubtelDisbursementAccount">Disbursement account</label>
                <input id="hubtelDisbursementAccount" name="hubtelDisbursementAccount" defaultValue={hubtel.disbursementAccount} className="input font-mono text-[12px]" placeholder="e.g. 2017295" />
                <p className="mt-1 text-[10px] text-ink-400">Used for refunds and payouts.</p>
              </div>
            </div>

            <details className="rounded-xl border border-ink-100 bg-ink-50/50 px-3 py-2">
              <summary className="cursor-pointer text-[11px] font-bold uppercase tracking-wide text-ink-500">
                API hosts &amp; callback
              </summary>
              <div className="mt-2 space-y-2">
                <div>
                  <label className="label" htmlFor="hubtelBaseUrl">Receive money / disburse host</label>
                  <input id="hubtelBaseUrl" name="hubtelBaseUrl" defaultValue={hubtel.baseUrl} className="input font-mono text-[11px]" />
                  <p className="mt-1 text-[10px] text-ink-400">Sandbox: https://rmp.sandbox.hubtel.com · Live: https://rmp.hubtel.com</p>
                </div>
                <div>
                  <label className="label" htmlFor="hubtelCheckoutBaseUrl">Hosted checkout host</label>
                  <input id="hubtelCheckoutBaseUrl" name="hubtelCheckoutBaseUrl" defaultValue={hubtel.checkoutBaseUrl} className="input font-mono text-[11px]" />
                </div>
                <div>
                  <label className="label" htmlFor="hubtelStatusBaseUrl">Transaction status host</label>
                  <input id="hubtelStatusBaseUrl" name="hubtelStatusBaseUrl" defaultValue={hubtel.statusBaseUrl} className="input font-mono text-[11px]" />
                </div>
                <div>
                  <label className="label" htmlFor="hubtelCallbackUrl">Callback URL</label>
                  <input id="hubtelCallbackUrl" name="hubtelCallbackUrl" defaultValue={hubtel.callbackUrl} className="input font-mono text-[10.5px]" />
                  <p className="mt-1 text-[10px] text-ink-400">Paste this into your Hubtel app settings.</p>
                </div>
              </div>
            </details>

            <label className="flex items-start gap-2 rounded-xl bg-amber-50/70 px-3 py-2.5 text-[11px] text-amber-900">
              <input type="checkbox" name="forceSimulator" defaultChecked={hubtel.forceSimulator} className="mt-0.5 h-3.5 w-3.5 rounded" />
              <span>
                <b>Force the in-app simulator</b> — keep credentials saved but skip all Hubtel calls. Useful when the
                API is unreachable from your network.
              </span>
            </label>
          </div>
        </section>

        <section className="rounded-2xl border border-ink-100 bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-[13.5px] font-bold text-ink-900">Ako delivery</h2>
              <p className="text-[11px] text-ink-400">Rider dispatch &amp; tracking</p>
            </div>
            <div className="flex items-center gap-1.5">
              {ako.environment && (
                <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[9.5px] font-bold uppercase text-sky-700">
                  {ako.environment} key
                </span>
              )}
              <span
                className={`rounded-full px-2 py-0.5 text-[9.5px] font-bold uppercase ${
                  ako.mode === "live" ? "bg-mint-50 text-mint-700" : "bg-amber-50 text-amber-700"
                }`}
              >
                {ako.mode === "live" ? "Live" : "Simulator"}
              </span>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {ako.fromEnv && (
              <p className="rounded-lg bg-sky-50 px-3 py-2 text-[10.5px] leading-4 text-sky-800">
                Loaded from <code>AKO_*</code> environment variables, which override these fields.
              </p>
            )}
            <div>
              <label className="label" htmlFor="akoApiKey">API key</label>
              <input
                id="akoApiKey"
                name="akoApiKey"
                type="password"
                autoComplete="new-password"
                className="input font-mono text-[12px]"
                placeholder={ako.hasSecret ? "•••••••• saved — leave blank to keep" : "ak_live_… / ak_test_…"}
              />
              <p className="mt-1 text-[10px] text-ink-400">
                {ako.keyHint ? `Saved key: ${ako.keyHint}` : "No key saved yet."}
              </p>
            </div>
            <div>
              <label className="label" htmlFor="akoApiSecret">API secret</label>
              <input
                id="akoApiSecret"
                name="akoApiSecret"
                type="password"
                autoComplete="new-password"
                className="input font-mono text-[12px]"
                placeholder={ako.hasSecret ? "•••••••• saved — leave blank to keep" : "Optional, if Ako issued one"}
              />
            </div>
            <div>
              <label className="label" htmlFor="akoBaseUrl">API base URL</label>
              <input id="akoBaseUrl" name="akoBaseUrl" defaultValue={ako.baseUrl} className="input font-mono text-[12px]" />
            </div>
            <div>
              <label className="label" htmlFor="akoWebhookSecret">Webhook signing secret</label>
              <input
                id="akoWebhookSecret"
                name="akoWebhookSecret"
                type="password"
                autoComplete="new-password"
                className="input font-mono text-[12px]"
                placeholder={ako.hasSecret ? "•••••••• saved — leave blank to keep" : "whsec_…"}
              />
              <p className="mt-1 text-[10.5px] text-ink-400">
                Webhook URL: <code>/api/webhooks/delivery/ako</code> — HMAC-SHA256 in <code>x-ako-signature</code>.
              </p>
            </div>
          </div>
        </section>
      </div>

      <div className="rounded-2xl border border-ink-100 bg-white p-5">
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={pending} className="btn btn-primary btn-md">
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save credentials
          </button>
          <span className="text-[10.5px] text-ink-400">
            Secrets are write-only — leave a secret field blank to keep the stored value.
          </span>
        </div>
        <div className="mt-3 flex flex-wrap gap-4">
          <label className="flex items-center gap-1.5 text-[10.5px] text-ink-500">
            <input type="checkbox" name="clearHubtel" className="h-3 w-3 rounded" /> Clear Hubtel keys
          </label>
          <label className="flex items-center gap-1.5 text-[10.5px] text-ink-500">
            <input type="checkbox" name="clearAko" className="h-3 w-3 rounded" /> Clear Ako keys
          </label>
        </div>
        <div className="mt-3">
          <Feedback state={state} />
        </div>
      </div>
    </form>
  );
}

export function IntegrationTester() {
  const [testState, testAction, testing] = useActionState<ActionState, FormData>(testIntegrationAction, {});

  return (
    <div className="rounded-2xl border border-ink-100 bg-white p-5">
      <h2 className="font-display text-[13.5px] font-bold text-ink-900">Connection tests</h2>
      <p className="mt-0.5 text-[11px] text-ink-400">
        Runs a live call against each provider using the saved credentials.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <form action={testAction}>
          <input type="hidden" name="provider" value="hubtel" />
          <button disabled={testing} className="btn btn-outline btn-sm">
            {testing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <TestTube2 className="h-3.5 w-3.5" />} Test Hubtel
          </button>
        </form>
        <form action={testAction}>
          <input type="hidden" name="provider" value="ako" />
          <button disabled={testing} className="btn btn-outline btn-sm">
            {testing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <TestTube2 className="h-3.5 w-3.5" />} Test Ako
          </button>
        </form>
      </div>
      <div className="mt-3">
        <Feedback state={testState} />
      </div>
    </div>
  );
}

// ── Store settings ──────────────────────────────────────────────────────────

const SETTINGS_FIELDS: Array<{ key: string; label: string; type?: string; hint?: string; wide?: boolean }> = [
  { key: "storeName", label: "Store name" },
  { key: "tagline", label: "Tagline" },
  { key: "supportEmail", label: "Support email", type: "email" },
  { key: "supportPhone", label: "Support phone" },
  { key: "whatsapp", label: "WhatsApp number" },
  { key: "storeHours", label: "Opening hours" },
  { key: "address", label: "Store address", wide: true },
  { key: "standardFee", label: "Standard delivery fee (GH₵)", type: "number" },
  { key: "expressFee", label: "Express delivery fee (GH₵)", type: "number" },
  { key: "freeShippingThreshold", label: "Free shipping threshold (GH₵)", type: "number" },
  { key: "vatRate", label: "VAT rate (%)", type: "number" },
  { key: "announcement", label: "Top-bar announcement", wide: true },
];

export function StoreSettingsForm({ settings }: { settings: Record<string, string> }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(saveStoreSettingsAction, {});

  return (
    <form action={formAction} className="rounded-2xl border border-ink-100 bg-white p-5">
      <div className="grid gap-3 sm:grid-cols-2">
        {SETTINGS_FIELDS.map((field) => (
          <div key={field.key} className={field.wide ? "sm:col-span-2" : ""}>
            <label className="label" htmlFor={field.key}>{field.label}</label>
            <input
              id={field.key}
              name={field.key}
              type={field.type ?? "text"}
              step={field.type === "number" ? "0.01" : undefined}
              defaultValue={settings[field.key] ?? ""}
              className="input"
            />
            {field.hint && <p className="mt-1 text-[10.5px] text-ink-400">{field.hint}</p>}
          </div>
        ))}
      </div>
      <div className="mt-4 flex items-center gap-3">
        <button type="submit" disabled={pending} className="btn btn-primary btn-md">
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save settings
        </button>
        <Feedback state={state} />
      </div>
      <p className="mt-3 flex items-start gap-1.5 text-[10.5px] text-ink-400">
        <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0" />
        Only super admins can change store-wide settings. Changes apply instantly across the storefront.
      </p>
    </form>
  );
}

// ── Team ────────────────────────────────────────────────────────────────────

export function InviteTeamForm() {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(inviteTeamMemberAction, {});

  return (
    <form action={formAction} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="team-name">Full name</label>
          <input id="team-name" name="name" className="input" required placeholder="Ama Boateng" />
        </div>
        <div>
          <label className="label" htmlFor="team-email">Email</label>
          <input id="team-email" name="email" type="email" className="input" required placeholder="ama@morgandeals.com" />
        </div>
        <div>
          <label className="label" htmlFor="team-role">Role</label>
          <select id="team-role" name="role" className="input" defaultValue="STAFF">
            <option value="STAFF">Staff — orders &amp; reviews</option>
            <option value="ADMIN">Administrator — products &amp; settings</option>
            <option value="SUPER_ADMIN">Super admin — full access</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="team-password">Temporary password</label>
          <input id="team-password" name="password" className="input font-mono" required minLength={8} placeholder="Min 8 characters" />
        </div>
      </div>
      <Feedback state={state} />
      <button type="submit" disabled={pending} className="btn btn-dark btn-md">
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Add team member
      </button>
    </form>
  );
}

export function CouponListFallback() {
  return <p className="text-[11.5px] text-ink-400">Loading…</p>;
}

export type { Coupon };
