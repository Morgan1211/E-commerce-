import Link from "next/link";
import { BookOpen, CheckCircle2, Copy, KeyRound, Webhook } from "lucide-react";
import { AdminPageHeader, Panel } from "@/components/admin/ui";
import { IntegrationForm, IntegrationTester } from "@/components/admin/forms";
import { getHubtelConfig, getAkoConfig } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default function AdminIntegrationsPage() {
  const hubtel = getHubtelConfig();
  const ako = getAkoConfig();
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  return (
    <div>
      <AdminPageHeader
        title="Integrations"
        description="Connect Hubtel payments and Ako delivery. Keys are stored server-side only."
        breadcrumb={[{ label: "Admin", href: "/admin" }, { label: "Integrations" }]}
        actions={
          <Link href="/admin/settings" className="btn btn-outline btn-sm">
            Store settings
          </Link>
        }
      />

      <div className="mb-3 grid gap-3 sm:grid-cols-3">
        <StatusTile
          title="Hubtel payments"
          mode={hubtel.mode}
          description={hubtel.configured ? "Credentials detected — live checkout enabled" : "Running in sandbox simulation"}
        />
        <StatusTile
          title="Ako delivery"
          mode={ako.mode}
          description={ako.configured ? "API key detected — real rider dispatch" : "Running in sandbox simulation"}
        />
        <div className="rounded-2xl border border-ink-100 bg-white p-4">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-ink-400">
            <CheckCircle2 className="h-3 w-3" /> Environment
          </p>
          <p className="mt-2 text-[13px] font-bold text-ink-900">{process.env.NODE_ENV ?? "development"}</p>
          <p className="mt-0.5 text-[10.5px] text-ink-400">Site URL: {site}</p>
        </div>
      </div>

      <IntegrationForm
        hubtel={{
          clientId: hubtel.clientId,
          merchantAccount: hubtel.merchantAccount,
          disbursementAccount: hubtel.disbursementAccount,
          callbackUrl: hubtel.callbackUrl,
          baseUrl: hubtel.baseUrl,
          checkoutBaseUrl: hubtel.checkoutBaseUrl,
          statusBaseUrl: hubtel.statusBaseUrl,
          mode: hubtel.mode,
          environment: hubtel.environment,
          hasSecret: Boolean(hubtel.clientSecret),
          forceSimulator: hubtel.forceSimulator,
          fromEnv: hubtel.fromEnv,
        }}
        ako={{
          keyHint: ako.apiKey ? `${ako.apiKey.slice(0, 8)}…${ako.apiKey.slice(-4)}` : "",
          baseUrl: ako.baseUrl,
          mode: ako.mode,
          environment: ako.environment,
          hasSecret: Boolean(ako.apiSecret || ako.webhookSecret),
          fromEnv: ako.fromEnv,
        }}
      />

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <IntegrationTester />

        <Panel title="Webhook endpoints" description="Register these on each provider dashboard">
          <div className="space-y-2">
            {[
              { label: "Hubtel payment callback", url: `${site}/api/payments/hubtel/callback` },
              { label: "Ako delivery updates", url: `${site}/api/webhooks/delivery/ako` },
            ].map((hook) => (
              <div key={hook.label} className="rounded-xl border border-ink-100 p-2.5">
                <p className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wide text-ink-400">
                  <Webhook className="h-3 w-3" /> {hook.label}
                </p>
                <code className="mt-1 block break-all text-[10.5px] text-ink-700">{hook.url}</code>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[10.5px] leading-4 text-ink-400">
            Both endpoints are idempotent: repeated callbacks never double-charge or duplicate an order state.
          </p>
        </Panel>
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <Panel title="How to get Hubtel keys">
          <ol className="space-y-2 text-[11.5px] leading-5 text-ink-600">
            <li>
              <span className="font-semibold text-ink-900">1.</span> Create or sign in to your{" "}
              <a href="https://developers.hubtel.com" target="_blank" rel="noreferrer" className="text-brand-600 underline">
                Hubtel developer account
              </a>
              .
            </li>
            <li>
              <span className="font-semibold text-ink-900">2.</span> Create an app to get your <b>Client ID</b> and{" "}
              <b>Client Secret</b>.
            </li>
            <li>
              <span className="font-semibold text-ink-900">3.</span> Copy your <b>Merchant Account number</b> from the
              dashboard.
            </li>
            <li>
              <span className="font-semibold text-ink-900">4.</span> Use the sandbox base URL
              <code className="mx-1 rounded bg-ink-100 px-1 py-0.5 text-[10px]">https://rmp.sandbox.hubtel.com</code>
              while testing.
            </li>
            <li>
              <span className="font-semibold text-ink-900">5.</span> Add the callback URL above in your Hubtel app
              settings, then save credentials here.
            </li>
          </ol>
        </Panel>

        <Panel title="How to connect Ako">
          <ol className="space-y-2 text-[11.5px] leading-5 text-ink-600">
            <li>
              <span className="font-semibold text-ink-900">1.</span> Request an API key from your Ako account manager.
            </li>
            <li>
              <span className="font-semibold text-ink-900">2.</span> Paste the key, secret and base URL here and save.
            </li>
            <li>
              <span className="font-semibold text-ink-900">3.</span> Set the delivery webhook URL in the Ako dashboard
              and share your signing secret.
            </li>
            <li>
              <span className="font-semibold text-ink-900">4.</span> Dispatch a test order from{" "}
              <Link href="/admin/orders" className="text-brand-600 underline">
                Orders
              </Link>
              .
            </li>
          </ol>
          <div className="mt-3 flex items-start gap-2 rounded-xl bg-ink-50 px-3 py-2.5">
            <KeyRound className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-400" />
            <p className="text-[10.5px] leading-4 text-ink-500">
              Without keys, Morgan Deals uses a deterministic simulator so the whole buy → pay → dispatch journey
              remains fully demoable. No fake charges are made.
            </p>
          </div>
        </Panel>
      </div>

      <div className="mt-3 flex items-start gap-2 rounded-2xl border border-ink-100 bg-ink-50/60 p-4">
        <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
        <p className="text-[11px] leading-5 text-ink-500">
          Full request/response mappings and the payload contract live in{" "}
          <code className="rounded bg-white px-1 py-0.5 text-[10px]">docs/INTEGRATIONS.md</code> in the repository.
        </p>
      </div>
      <span className="hidden">
        <Copy className="h-3 w-3" />
      </span>
    </div>
  );
}

function StatusTile({ title, mode, description }: { title: string; mode: string; description: string }) {
  const live = mode === "live";
  return (
    <div className="rounded-2xl border border-ink-100 bg-white p-4">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-bold uppercase tracking-wide text-ink-400">{title}</p>
        <span
          className={`rounded-full px-2 py-0.5 text-[9.5px] font-bold uppercase ${
            live ? "bg-mint-50 text-mint-700" : "bg-amber-50 text-amber-700"
          }`}
        >
          {live ? "Live" : "Sandbox"}
        </span>
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-900">
        <span className={`h-1.5 w-1.5 rounded-full ${live ? "bg-mint-500" : "bg-amber-500"}`} />
        {live ? "Connected" : "Simulation mode"}
      </p>
      <p className="mt-0.5 text-[10.5px] leading-4 text-ink-400">{description}</p>
    </div>
  );
}
