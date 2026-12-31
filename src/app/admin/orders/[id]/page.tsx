import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ExternalLink, Mail, MapPin, Phone, Printer, User } from "lucide-react";
import { AdminPageHeader, Panel } from "@/components/admin/ui";
import { OrderControls } from "@/components/admin/order-controls";
import { StatusPill } from "@/components/ui/status-pill";
import {
  getOrderById,
  getOrderDelivery,
  getOrderEvents,
  getOrderPayment,
} from "@/lib/services/orders";
import { getHubtelConfig } from "@/lib/settings";
import { formatDate, formatMoney, paymentChannelMeta, statusLabel } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const orderId = Number(id);
  if (!Number.isFinite(orderId)) notFound();

  const order = getOrderById(orderId);
  if (!order) notFound();

  const events = getOrderEvents(order.id);
  const payment = getOrderPayment(order.id);
  const delivery = getOrderDelivery(order.id);
  const hubtel = getHubtelConfig();
  const address = order.shipping_address;

  return (
    <div>
      <AdminPageHeader
        title={`Order ${order.reference}`}
        description={`${formatDate(order.placed_at, "long")} · ${order.items?.length ?? 0} line items`}
        breadcrumb={[{ label: "Admin", href: "/admin" }, { label: "Orders", href: "/admin/orders" }, { label: order.reference }]}
        actions={
          <>
            <Link href={`/orders/${order.reference}`} target="_blank" className="btn btn-outline btn-sm">
              <ExternalLink className="h-3.5 w-3.5" /> Customer view
            </Link>
            <a href={`/api/orders/${order.reference}/invoice`} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
              <Printer className="h-3.5 w-3.5" /> Invoice
            </a>
          </>
        }
      />

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <StatusPill status={order.status} />
        <StatusPill status={order.payment_status} />
        <span className="rounded-full bg-white px-2.5 py-1 text-[10.5px] font-semibold text-ink-600 ring-1 ring-inset ring-ink-200">
          {paymentChannelMeta(order.payment_channel).label}
        </span>
        <span className="rounded-full bg-white px-2.5 py-1 text-[10.5px] font-semibold text-ink-600 ring-1 ring-inset ring-ink-200">
          {order.delivery_method} delivery
        </span>
      </div>

      <div className="grid gap-3 xl:grid-cols-[1fr_360px]">
        <div className="space-y-3">
          <Panel title="Items">
            <ul className="divide-y divide-ink-100">
              {order.items?.map((item) => (
                <li key={item.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                  <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-ink-100">
                    <Image src={item.image_url ?? "/images/placeholder.png"} alt="" fill sizes="44px" className="object-contain p-1" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-[12px] font-medium text-ink-800">{item.name}</p>
                    <p className="text-[10.5px] text-ink-400">
                      {item.sku} · {formatMoney(item.unit_price)} × {item.quantity}
                    </p>
                  </div>
                  <p className="text-[12px] font-semibold text-ink-900">{formatMoney(item.line_total)}</p>
                </li>
              ))}
            </ul>

            <dl className="mt-3 space-y-1.5 border-t border-ink-100 pt-3 text-[11.5px]">
              <div className="flex justify-between">
                <dt className="text-ink-500">Subtotal</dt>
                <dd className="text-ink-900">{formatMoney(order.subtotal)}</dd>
              </div>
              {order.discount_total > 0 && (
                <div className="flex justify-between text-mint-700">
                  <dt>Discount ({order.coupon_code})</dt>
                  <dd>− {formatMoney(order.discount_total)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-ink-500">Delivery</dt>
                <dd className="text-ink-900">{order.shipping_total === 0 ? "Free" : formatMoney(order.shipping_total)}</dd>
              </div>
              <div className="flex justify-between border-t border-ink-100 pt-2">
                <dt className="font-bold text-ink-900">Total</dt>
                <dd className="font-display text-[15px] font-extrabold text-ink-900">{formatMoney(order.total)}</dd>
              </div>
            </dl>
          </Panel>

          <div className="grid gap-3 sm:grid-cols-2">
            <Panel title="Customer">
              <ul className="space-y-2 text-[11.5px] text-ink-600">
                <li className="flex items-center gap-2">
                  <User className="h-3.5 w-3.5 text-ink-400" /> {order.customer_name}
                </li>
                <li className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-ink-400" />
                  <a href={`mailto:${order.customer_email}`} className="hover:text-brand-600">
                    {order.customer_email}
                  </a>
                </li>
                <li className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-ink-400" />
                  <a href={`tel:${order.customer_phone}`} className="hover:text-brand-600">
                    {order.customer_phone}
                  </a>
                </li>
                {order.customer_note && (
                  <li className="rounded-lg bg-amber-50 px-2.5 py-2 text-[11px] text-amber-800">
                    “{order.customer_note}”
                  </li>
                )}
              </ul>
            </Panel>

            <Panel title="Shipping address">
              <div className="flex gap-2 text-[11.5px] leading-5 text-ink-600">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-400" />
                <div>
                  <p className="font-semibold text-ink-900">{address.recipient_name}</p>
                  <p>{address.line1}</p>
                  {address.area && <p>{address.area}</p>}
                  <p>
                    {address.city}, {address.region}
                  </p>
                  {address.landmark && <p className="text-ink-400">{address.landmark}</p>}
                  <p>{address.phone}</p>
                </div>
              </div>
            </Panel>
          </div>

          {delivery && (
            <Panel title="Delivery" description={`Provider: ${delivery.provider.toUpperCase()} · status ${statusLabel(delivery.status)}`}>
              <div className="grid gap-2 sm:grid-cols-2">
                {[
                  ["Rider", delivery.rider_name ?? "—"],
                  ["Rider phone", delivery.rider_phone ?? "—"],
                  ["Vehicle", delivery.vehicle ?? "—"],
                  ["Distance", delivery.distance_km ? `${delivery.distance_km} km` : "—"],
                  ["Fee", formatMoney(delivery.fee)],
                  ["ETA", delivery.eta_minutes ? `${delivery.eta_minutes} mins` : "—"],
                  ["Reference", delivery.provider_reference ?? "—"],
                  ["Updated", formatDate(delivery.updated_at, "long")],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between rounded-lg bg-ink-50/70 px-2.5 py-1.5">
                    <span className="text-[10.5px] uppercase tracking-wide text-ink-400">{label}</span>
                    <span className="text-[11px] font-medium text-ink-800">{value}</span>
                  </div>
                ))}
              </div>
              {delivery.tracking_url && (
                <a href={delivery.tracking_url} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm mt-3">
                  <ExternalLink className="h-3 w-3" /> Open tracking page
                </a>
              )}
            </Panel>
          )}

          <Panel title="Timeline">
            <ol className="space-y-2.5">
              {events.map((event) => (
                <li key={event.id} className="flex gap-2.5">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-400" />
                  <div>
                    <p className="text-[11.5px] font-medium text-ink-800">{event.note ?? statusLabel(event.status)}</p>
                    <p className="text-[10px] text-ink-400">
                      {formatDate(event.created_at, "long")} · {event.actor}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <aside className="space-y-3">
          <Panel title="Manage order">
            <OrderControls
              orderId={order.id}
              status={order.status}
              paymentStatus={order.payment_status}
              hasDelivery={Boolean(delivery)}
              paymentChannel={order.payment_channel}
            />
          </Panel>

          <Panel title="Payment record">
            {payment ? (
              <div className="space-y-2 text-[11.5px]">
                <Row label="Provider" value={payment.provider} />
                <Row label="Channel" value={payment.channel} />
                <Row label="Status" value={<StatusPill status={payment.status} />} />
                <Row label="Amount" value={formatMoney(payment.amount)} />
                <Row label="Client ref" value={payment.client_reference} mono />
                <Row label="Provider ref" value={payment.provider_reference ?? "—"} mono />
                <Row label="Paid at" value={payment.paid_at ? formatDate(payment.paid_at, "long") : "—"} />
                {payment.message && <p className="rounded-lg bg-ink-50 px-2.5 py-2 text-[10.5px] text-ink-500">{payment.message}</p>}
                <p className="pt-1 text-[10px] text-ink-400">
                  Hubtel mode: <span className="font-semibold">{hubtel.mode}</span>
                </p>
              </div>
            ) : (
              <p className="text-[11.5px] text-ink-400">No payment attempt recorded.</p>
            )}
          </Panel>
        </aside>
      </div>
    </div>
  );
}

function Row({ label, value, mono }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-[10.5px] uppercase tracking-wide text-ink-400">{label}</span>
      <span className={`text-right text-[11px] font-medium text-ink-800 ${mono ? "font-mono text-[10px]" : ""}`}>
        {value}
      </span>
    </div>
  );
}
