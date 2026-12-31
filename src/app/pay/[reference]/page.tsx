import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Lock, Truck } from "lucide-react";
import { PaymentPanel } from "@/components/shop/payment-panel";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { getOrderByReference, getOrderPayment } from "@/lib/services/orders";
import { getHubtelConfig } from "@/lib/settings";
import { formatMoney } from "@/lib/utils";

export const metadata: Metadata = { title: "Complete payment" };
export const dynamic = "force-dynamic";

export default async function PayPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  const order = getOrderByReference(decodeURIComponent(reference));
  if (!order) notFound();
  if (order.payment_status === "PAID") redirect(`/orders/${order.reference}?paid=1`);

  const payment = getOrderPayment(order.id);
  const config = getHubtelConfig();

  // A live merchant can still have individual payments served by the simulator
  // (no credentials yet, forced simulation, or Hubtel unreachable). The record on
  // the payment row is authoritative for which checkout UI to show.
  const paymentRaw = (() => {
    try {
      return JSON.parse(payment?.raw_response ?? "{}") as Record<string, unknown>;
    } catch {
      return {} as Record<string, unknown>;
    }
  })();
  const panelMode: "live" | "sandbox-simulation" =
    config.mode === "live" && !paymentRaw.simulated && (payment?.checkout_url || paymentRaw.mode !== "sandbox-simulation")
      ? "live"
      : "sandbox-simulation";

  return (
    <div className="bg-ink-50/40">
      <div className="container-page py-5">
        <Breadcrumbs items={[{ label: "Checkout", href: "/cart" }, { label: "Payment" }]} />

        <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_420px]">
          <div>
            <Link href="/products" className="mb-4 inline-flex items-center gap-1.5 text-[12.5px] text-ink-500 hover:text-ink-900">
              <ArrowLeft className="h-3.5 w-3.5" /> Continue shopping
            </Link>
            <h1 className="font-display text-2xl font-extrabold text-ink-900">Complete your payment</h1>
            <p className="mt-1 text-[13px] text-ink-500">
              Order <span className="font-semibold text-ink-800">{order.reference}</span> · We’ll email your
              receipt to {order.customer_email}
            </p>

            <div className="mt-5 rounded-2xl border border-ink-100 bg-white p-5 shadow-card">
              <h2 className="font-display text-[15px] font-bold text-ink-900">Order summary</h2>
              <ul className="mt-3 divide-y divide-ink-100">
                {order.items?.map((item) => (
                  <li key={item.id} className="flex gap-3 py-3">
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-ink-100">
                      <Image src={item.image_url ?? "/images/placeholder.png"} alt="" fill sizes="56px" className="object-contain p-1" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-[12.5px] font-medium text-ink-800">{item.name}</p>
                      <p className="text-[11px] text-ink-400">Qty {item.quantity}</p>
                    </div>
                    <p className="text-[12.5px] font-semibold text-ink-900">{formatMoney(item.line_total)}</p>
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
                  <dt className="text-ink-500">Delivery</dt>
                  <dd className="text-ink-900">
                    {order.shipping_total === 0 ? "Free" : formatMoney(order.shipping_total)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-ink-100 pt-2.5">
                  <dt className="font-display text-[14px] font-bold text-ink-900">Total</dt>
                  <dd className="font-display text-[18px] font-extrabold text-ink-900">{formatMoney(order.total)}</dd>
                </div>
              </dl>
            </div>

            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <div className="flex items-center gap-2 rounded-xl border border-ink-100 bg-white px-3.5 py-3">
                <Truck className="h-4 w-4 text-brand-500" />
                <p className="text-[11.5px] text-ink-600">
                  Delivering to <span className="font-semibold text-ink-900">{order.shipping_address.city}</span>,{" "}
                  {order.shipping_address.region}
                </p>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-ink-100 bg-white px-3.5 py-3">
                <Lock className="h-4 w-4 text-mint-500" />
                <p className="text-[11.5px] text-ink-600">Encrypted checkout · PCI compliant</p>
              </div>
            </div>
          </div>

          <aside className="lg:sticky lg:top-32 lg:self-start">
            <PaymentPanel
              reference={order.reference}
              amount={order.total}
              channel={order.payment_channel}
              payment={payment}
              mode={panelMode}
              orderStatus={order.payment_status}
            />
          </aside>
        </div>
      </div>
    </div>
  );
}
