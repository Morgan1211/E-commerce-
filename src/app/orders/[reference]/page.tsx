import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Download,
  Headphones,
  MapPin,
  Package,
  Printer,
  Truck,
} from "lucide-react";
import { OrderTimeline } from "@/components/order/order-timeline";
import { StatusPill } from "@/components/ui/status-pill";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import {
  getOrderByReference,
  getOrderDelivery,
  getOrderEvents,
  getOrderPayment,
} from "@/lib/services/orders";
import { getCurrentUser } from "@/lib/auth/session";
import { formatDate, formatMoney, paymentChannelMeta } from "@/lib/utils";

export const metadata: Metadata = { title: "Order details" };
export const dynamic = "force-dynamic";

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ reference: string }>;
  searchParams: Promise<{ paid?: string }>;
}) {
  const { reference } = await params;
  const { paid } = await searchParams;
  const order = getOrderByReference(decodeURIComponent(reference));
  if (!order) notFound();

  const [events, delivery, payment, user] = await Promise.all([
    Promise.resolve(getOrderEvents(order.id)),
    Promise.resolve(getOrderDelivery(order.id)),
    Promise.resolve(getOrderPayment(order.id)),
    getCurrentUser(),
  ]);

  const isOwner = user && (order.user_id === user.id || ["STAFF", "ADMIN", "SUPER_ADMIN"].includes(user.role));
  const showSuccess = paid === "1" || order.payment_status === "PAID";

  return (
    <div className="bg-ink-50/40">
      <div className="container-page py-5">
        <Breadcrumbs
          items={[
            ...(user ? [{ label: "My orders", href: "/account/orders" }] : []),
            { label: order.reference },
          ]}
        />

        {showSuccess && (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-mint-200 bg-mint-50 p-4">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-mint-500">
              <CheckCircle2 className="h-5 w-5 text-white" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-display text-[15px] font-bold text-mint-900">Thank you — your order is confirmed!</p>
              <p className="text-[12px] text-mint-800">
                We’ve emailed a receipt to {order.customer_email}. Ako riders will pick it up shortly.
              </p>
            </div>
            <Link href="/products" className="btn btn-primary btn-sm">
              Continue shopping <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-2xl font-extrabold text-ink-900">Order {order.reference}</h1>
              <StatusPill status={order.status} />
            </div>
            <p className="mt-1 text-[12.5px] text-ink-500">
              Placed {formatDate(order.placed_at, "long")} · {order.items?.length ?? 0} item
              {(order.items?.length ?? 0) === 1 ? "" : "s"} · {formatMoney(order.total)}
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/track" className="btn btn-outline btn-sm">
              <Truck className="h-3.5 w-3.5" /> Track
            </Link>
            <a href={`/api/orders/${order.reference}/invoice`} className="btn btn-outline btn-sm">
              <Printer className="h-3.5 w-3.5" /> Invoice
            </a>
          </div>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_360px]">
          <div className="space-y-4">
            <OrderTimeline status={order.status} events={events} delivery={delivery} />

            <div className="rounded-2xl border border-ink-100 bg-white p-5">
              <h2 className="font-display text-[15px] font-bold text-ink-900">Items in this order</h2>
              <ul className="mt-3 divide-y divide-ink-100">
                {order.items?.map((item) => (
                  <li key={item.id} className="flex gap-3 py-3">
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-ink-100">
                      <Image
                        src={item.image_url ?? "/images/placeholder.png"}
                        alt=""
                        fill
                        sizes="64px"
                        className="object-contain p-1.5"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/product/${item.slug}`}
                        className="line-clamp-2 text-[13px] font-medium text-ink-800 hover:text-brand-600"
                      >
                        {item.name}
                      </Link>
                      <p className="mt-0.5 text-[11px] text-ink-400">
                        SKU {item.sku} · Qty {item.quantity}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[13px] font-bold text-ink-900">{formatMoney(item.line_total)}</p>
                      <p className="text-[11px] text-ink-400">{formatMoney(item.unit_price)} each</p>
                    </div>
                  </li>
                ))}
              </ul>

              <dl className="mt-3 space-y-1.5 border-t border-ink-100 pt-3 text-[12.5px]">
                <div className="flex justify-between">
                  <dt className="text-ink-500">Subtotal</dt>
                  <dd className="text-ink-900">{formatMoney(order.subtotal)}</dd>
                </div>
                {order.discount_total > 0 && (
                  <div className="flex justify-between text-mint-700">
                    <dt>Discount {order.coupon_code ? `(${order.coupon_code})` : ""}</dt>
                    <dd>− {formatMoney(order.discount_total)}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-ink-500">Delivery ({order.delivery_method})</dt>
                  <dd className="text-ink-900">
                    {order.shipping_total === 0 ? "Free" : formatMoney(order.shipping_total)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-ink-100 pt-2.5">
                  <dt className="font-display text-[14px] font-bold text-ink-900">Total</dt>
                  <dd className="font-display text-[17px] font-extrabold text-ink-900">{formatMoney(order.total)}</dd>
                </div>
              </dl>
            </div>
          </div>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-ink-100 bg-white p-5">
              <h2 className="flex items-center gap-2 font-display text-[14px] font-bold text-ink-900">
                <MapPin className="h-4 w-4 text-ink-400" /> Delivery address
              </h2>
              <div className="mt-2.5 text-[12.5px] leading-6 text-ink-600">
                <p className="font-semibold text-ink-900">{order.shipping_address.recipient_name}</p>
                <p>{order.shipping_address.line1}</p>
                {order.shipping_address.area && <p>{order.shipping_address.area}</p>}
                <p>
                  {order.shipping_address.city}, {order.shipping_address.region}
                </p>
                {order.shipping_address.landmark && <p className="text-ink-400">{order.shipping_address.landmark}</p>}
                <p className="mt-1.5 flex items-center gap-1.5 text-ink-500">
                  {order.customer_phone}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-ink-100 bg-white p-5">
              <h2 className="flex items-center gap-2 font-display text-[14px] font-bold text-ink-900">
                <CreditCard className="h-4 w-4 text-ink-400" /> Payment
              </h2>
              <div className="mt-2.5 space-y-2 text-[12.5px]">
                <div className="flex items-center justify-between">
                  <span className="text-ink-500">Method</span>
                  <span className="font-semibold text-ink-900">{paymentChannelMeta(order.payment_channel).label}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-ink-500">Status</span>
                  <StatusPill status={order.payment_status} />
                </div>
                {payment?.provider_reference && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-ink-500">Reference</span>
                    <span className="truncate font-mono text-[11px] text-ink-700">{payment.provider_reference}</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-ink-500">Amount</span>
                  <span className="font-bold text-ink-900">{formatMoney(order.total)}</span>
                </div>
              </div>
              {order.payment_status === "PENDING" && (
                <Link href={`/pay/${order.reference}`} className="btn btn-primary btn-md mt-3 w-full">
                  Complete payment
                </Link>
              )}
            </div>

            <div className="rounded-2xl border border-ink-100 bg-white p-5">
              <h2 className="flex items-center gap-2 font-display text-[14px] font-bold text-ink-900">
                <Package className="h-4 w-4 text-ink-400" /> Need help?
              </h2>
              <p className="mt-2 text-[12px] leading-5 text-ink-500">
                Our support team can help with delivery changes, returns or refunds.
              </p>
              <div className="mt-3 flex flex-col gap-2">
                <Link href="/help" className="btn btn-outline btn-sm">
                  <Headphones className="h-3.5 w-3.5" /> Contact support
                </Link>
                {isOwner && order.payment_status === "PAID" && (
                  <Link href="/account/orders" className="btn btn-ghost btn-sm">
                    <Download className="h-3.5 w-3.5" /> Download receipts
                  </Link>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
