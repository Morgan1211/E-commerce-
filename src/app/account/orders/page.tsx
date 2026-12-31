import Link from "next/link";
import { ArrowRight, Package, Printer, RefreshCw } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { query } from "@/lib/db";
import { StatusPill } from "@/components/ui/status-pill";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDate, formatMoney, paymentChannelMeta } from "@/lib/utils";
import type { Order, OrderItem } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function MyOrdersPage() {
  const user = await requireUser();
  const orders = query<Order>("SELECT * FROM orders WHERE user_id = ? ORDER BY placed_at DESC LIMIT 50", [user.id]);

  const itemsByOrder = new Map<number, OrderItem[]>();
  for (const order of orders) {
    itemsByOrder.set(
      order.id,
      query<OrderItem>("SELECT * FROM order_items WHERE order_id = ? LIMIT 3", [order.id]),
    );
  }

  return (
    <div>
      <div className="mb-4">
        <h1 className="font-display text-2xl font-extrabold text-ink-900">My orders</h1>
        <p className="mt-1 text-[13px] text-ink-500">Track deliveries, download invoices and re-order favourites.</p>
      </div>

      {orders.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No orders yet"
          description="When you place an order it will show up here with live delivery updates."
          actionLabel="Browse products"
          actionHref="/products"
        />
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const items = itemsByOrder.get(order.id) ?? [];
            return (
              <article key={order.id} className="rounded-2xl border border-ink-100 bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-ink-100 pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/orders/${order.reference}`}
                        className="font-display text-[14px] font-bold text-ink-900 hover:text-brand-600"
                      >
                        {order.reference}
                      </Link>
                      <StatusPill status={order.status} />
                      <StatusPill status={order.payment_status} />
                    </div>
                    <p className="mt-1 text-[11.5px] text-ink-400">
                      Placed {formatDate(order.placed_at, "long")} · {paymentChannelMeta(order.payment_channel).label}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-[16px] font-extrabold text-ink-900">{formatMoney(order.total)}</p>
                    <p className="text-[11px] text-ink-400">
                      {items.length} item{items.length === 1 ? "" : "s"} shown
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3">
                  <div className="flex gap-2">
                    {items.map((item) => (
                      <div key={item.id} className="rounded-lg bg-ink-50 px-2.5 py-1.5 text-[11px] text-ink-600">
                        <span className="line-clamp-1 max-w-[180px]">{item.name}</span>
                        <span className="text-ink-400">× {item.quantity}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Link href={`/orders/${order.reference}`} className="btn btn-outline btn-sm">
                      Details <ArrowRight className="h-3 w-3" />
                    </Link>
                    {order.payment_status === "PENDING" && (
                      <Link href={`/pay/${order.reference}`} className="btn btn-primary btn-sm">
                        Pay now
                      </Link>
                    )}
                    {order.status === "DELIVERED" && (
                      <Link href={`/products`} className="btn btn-ghost btn-sm">
                        <RefreshCw className="h-3 w-3" /> Buy again
                      </Link>
                    )}
                    <a
                      href={`/api/orders/${order.reference}/invoice`}
                      className="btn btn-ghost btn-sm"
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Printer className="h-3 w-3" /> Invoice
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
