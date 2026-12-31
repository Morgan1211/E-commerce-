import Link from "next/link";
import { ExternalLink, MapPin, Package, Truck } from "lucide-react";
import { AdminPageHeader, Panel, StatCard, TableShell, Td, Th } from "@/components/admin/ui";
import { StatusPill } from "@/components/ui/status-pill";
import { query } from "@/lib/db";
import { getDeliveryStats } from "@/lib/services/analytics";
import { getAkoConfig } from "@/lib/settings";
import { formatDate, formatMoney, statusLabel } from "@/lib/utils";
import type { Order } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminDeliveriesPage() {
  const deliveries = query<{
    id: number;
    order_id: number;
    reference: string;
    status: string;
    rider_name: string | null;
    rider_phone: string | null;
    vehicle: string | null;
    dropoff_address: string | null;
    distance_km: number | null;
    fee: number;
    eta_minutes: number | null;
    tracking_url: string | null;
    provider_reference: string | null;
    created_at: string;
  }>(
    `SELECT d.*, o.reference FROM deliveries d JOIN orders o ON o.id = d.order_id
     ORDER BY d.created_at DESC LIMIT 50`,
  );

  const awaitingDispatch = query<Order>(
    `SELECT * FROM orders WHERE payment_status IN ('PAID') AND status IN ('PAID','PROCESSING','PACKED')
     AND id NOT IN (SELECT order_id FROM deliveries) ORDER BY placed_at ASC LIMIT 12`,
  );

  const stats = getDeliveryStats();
  const ako = getAkoConfig();
  const totalFees = stats.reduce((sum, row) => sum + row.fees, 0);
  const inTransit = stats.find((row) => row.status === "IN_TRANSIT")?.count ?? 0;
  const delivered = stats.find((row) => row.status === "DELIVERED")?.count ?? 0;

  return (
    <div>
      <AdminPageHeader
        title="Deliveries"
        description={`Ako rider dispatch · ${ako.mode === "live" ? "live API" : "sandbox simulation"}`}
        breadcrumb={[{ label: "Admin", href: "/admin" }, { label: "Deliveries" }]}
      />

      <div className="mb-3 grid gap-3 sm:grid-cols-4">
        <StatCard label="Total deliveries" value={String(stats.reduce((sum, row) => sum + row.count, 0))} icon={Truck} tone="brand" />
        <StatCard label="In transit now" value={String(inTransit)} icon={MapPin} tone="sky" />
        <StatCard label="Delivered" value={String(delivered)} icon={Package} tone="mint" />
        <StatCard label="Delivery fees collected" value={formatMoney(totalFees, { decimals: false })} icon={Truck} tone="violet" />
      </div>

      <div className="grid gap-3 xl:grid-cols-[1fr_360px]">
        <Panel title="Delivery log" description="Every Ako dispatch with rider details">
          <TableShell>
            <thead>
              <tr>
                <Th>Order</Th>
                <Th>Rider</Th>
                <Th>Destination</Th>
                <Th>Distance</Th>
                <Th>Fee</Th>
                <Th>Status</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {deliveries.length === 0 && (
                <tr>
                  <Td className="py-10 text-center text-ink-400">No deliveries dispatched yet.</Td>
                </tr>
              )}
              {deliveries.map((delivery) => (
                <tr key={delivery.id} className="hover:bg-ink-50/50">
                  <Td>
                    <Link href={`/admin/orders/${delivery.order_id}`} className="font-semibold text-ink-900 hover:text-brand-600">
                      {delivery.reference}
                    </Link>
                    <p className="text-[10px] text-ink-400">{formatDate(delivery.created_at)}</p>
                  </Td>
                  <Td>
                    <p className="text-[11.5px] font-medium text-ink-800">{delivery.rider_name ?? "Assigning…"}</p>
                    <p className="text-[10px] text-ink-400">{delivery.rider_phone ?? "—"}</p>
                    <p className="text-[10px] text-ink-400">{delivery.vehicle ?? ""}</p>
                  </Td>
                  <Td className="max-w-[200px] text-[11px] text-ink-600">
                    <span className="line-clamp-2">{delivery.dropoff_address ?? "—"}</span>
                  </Td>
                  <Td className="text-[11px]">{delivery.distance_km ? `${delivery.distance_km} km` : "—"}</Td>
                  <Td className="text-[11px] font-semibold text-ink-900">{formatMoney(delivery.fee)}</Td>
                  <Td>
                    <StatusPill status={delivery.status} />
                    {delivery.eta_minutes ? (
                      <p className="mt-0.5 text-[9.5px] text-ink-400">ETA {delivery.eta_minutes}m</p>
                    ) : null}
                  </Td>
                  <Td>
                    {delivery.tracking_url && (
                      <a href={delivery.tracking_url} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline" aria-label="Track">
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        </Panel>

        <div className="space-y-3">
          <Panel title="Awaiting dispatch" description="Paid orders with no rider yet">
            {awaitingDispatch.length === 0 ? (
              <p className="text-[11.5px] text-ink-400">All paid orders have been dispatched. 🎉</p>
            ) : (
              <ul className="space-y-2">
                {awaitingDispatch.map((order) => (
                  <li key={order.id} className="rounded-xl border border-ink-100 p-2.5">
                    <div className="flex items-center justify-between">
                      <Link href={`/admin/orders/${order.id}`} className="text-[11.5px] font-semibold text-ink-900 hover:text-brand-600">
                        {order.reference}
                      </Link>
                      <span className="text-[10.5px] text-ink-400">{formatMoney(order.total)}</span>
                    </div>
                    <p className="mt-0.5 text-[10.5px] text-ink-500">
                      {order.customer_name} · {order.shipping_address.city}
                    </p>
                    <Link href={`/admin/orders/${order.id}`} className="btn btn-primary btn-sm mt-2 w-full">
                      Dispatch rider
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Provider status">
            <div className="space-y-2 text-[11.5px]">
              <div className="flex items-center justify-between">
                <span className="text-ink-500">Provider</span>
                <span className="font-semibold text-ink-900">Ako</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-500">Mode</span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${ako.mode === "live" ? "bg-mint-50 text-mint-700" : "bg-amber-50 text-amber-700"}`}>
                  {ako.mode}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-500">Webhook</span>
                <code className="text-[10px] text-ink-600">/api/webhooks/delivery/ako</code>
              </div>
            </div>
            <Link href="/admin/integrations" className="btn btn-outline btn-sm mt-3 w-full">
              Configure Ako
            </Link>
          </Panel>

          <Panel title="Status summary">
            <ul className="space-y-1.5 text-[11.5px]">
              {stats.map((row) => (
                <li key={row.status} className="flex items-center justify-between">
                  <span className="text-ink-500">{statusLabel(row.status)}</span>
                  <span className="font-semibold text-ink-900">{row.count}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}
