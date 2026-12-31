import { AdminPageHeader, Panel } from "@/components/admin/ui";
import { StoreSettingsForm } from "@/components/admin/forms";
import { getStoreConfig } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default function AdminSettingsPage() {
  const config = getStoreConfig();
  const settings: Record<string, string> = {
    storeName: config.storeName,
    tagline: config.tagline,
    supportEmail: config.supportEmail,
    supportPhone: config.supportPhone,
    whatsapp: config.whatsapp,
    storeHours: config.storeHours,
    address: config.address,
    announcement: config.announcement,
    vatRate: String(config.vatRate),
    freeShippingThreshold: String(config.freeShippingThreshold),
    standardFee: String(config.standardFee),
    expressFee: String(config.expressFee),
  };

  return (
    <div>
      <AdminPageHeader
        title="Store settings"
        description="Brand, contact details, delivery fees and storefront copy"
        breadcrumb={[{ label: "Admin", href: "/admin" }, { label: "Settings" }]}
      />

      <div className="grid gap-3 xl:grid-cols-[1fr_320px]">
        <StoreSettingsForm settings={settings} />

        <div className="space-y-3">
          <Panel title="Delivery pricing logic">
            <ul className="space-y-2 text-[11.5px] leading-5 text-ink-600">
              <li>• Orders at or above the free-shipping threshold ship free.</li>
              <li>• Express adds the express fee unless free shipping applies.</li>
              <li>• Pickup at the store is always free of charge.</li>
              <li>• Ako quotes are recorded per delivery for reconciliation.</li>
            </ul>
          </Panel>

          <Panel title="Environment">
            <div className="space-y-1.5 text-[11px]">
              {[
                ["Node environment", process.env.NODE_ENV ?? "development"],
                ["Site URL", process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"],
                ["Database", "SQLite (data/morgan-deals.db)"],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-2">
                  <span className="text-ink-500">{label}</span>
                  <span className="text-right font-medium text-ink-800">{value}</span>
                </div>
              ))}
            </div>
          </Panel>

          <Panel title="Danger zone">
            <p className="text-[11px] leading-5 text-ink-500">
              To reset the demo catalogue run <code className="rounded bg-ink-100 px-1 py-0.5 text-[10px]">npm run db:reset</code>{" "}
              and restart the server. This deletes all orders and products.
            </p>
          </Panel>
        </div>
      </div>
    </div>
  );
}
