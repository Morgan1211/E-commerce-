import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Bell, Package, ShoppingBag, Truck, Wallet } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { query, queryOne } from "@/lib/db";
import { StatusPill } from "@/components/ui/status-pill";
import { formatDate, formatMoney } from "@/lib/utils";
import type { Order } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AccountOverviewPage() {
  const user = await requireUser();

  const stats = queryOne<{ orders: number; spend: number; pending: number }>(
    `SELECT COUNT(*) as orders,
            COALESCE(SUM(CASE WHEN payment_status = 'PAID' THEN total ELSE 0 END), 0) as spend,
            COALESCE(SUM(CASE WHEN status NOT IN ('DELIVERED','CANCELLED','REFUNDED') THEN 1 ELSE 0 END), 0) as pending
     FROM orders WHERE user_id = ?`,
    [user.id],
  );

  const recentOrders = query<Order>("SELECT * FROM orders WHERE user_id = ? ORDER BY placed_at DESC LIMIT 3", [user.id]);
  const notifications = query<{ id: number; title: string; body: string; created_at: string; is_read: number }>(
    "SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 4",
    [user.id],
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink-900">Hello, {user.first_name} 👋</h1>
        <p className="mt-1 text-[13px] text-ink-500">
          Here’s what’s happening with your account. Member since {formatDate(user.created_at)}.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total orders", value: String(stats?.orders ?? 0), icon: ShoppingBag, tone: "text-brand-600 bg-brand-50" },
          { label: "Lifetime spend", value: formatMoney(stats?.spend ?? 0, { decimals: false }), icon: Wallet, tone: "text-mint-600 bg-mint-50" },
          { label: "In progress", value: String(stats?.pending ?? 0), icon: Truck, tone: "text-sky-600 bg-sky-50" },
          { label: "Unread alerts", value: String(notifications.filter((item) => !item.is_read).length), icon: Bell, tone: "text-violet-600 bg-violet-50" },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl border border-ink-100 bg-white p-4">
            <span className={`grid h-9 w-9 place-items-center rounded-xl ${item.tone}`}>
              <item.icon className="h-4 w-4" />
            </span>
            <p className="mt-3 font-display text-[22px] font-extrabold leading-none text-ink-900">{item.value}</p>
            <p className="mt-1 text-[11.5px] text-ink-400">{item.label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-2xl border border-ink-100 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[15px] font-bold text-ink-900">Recent orders</h2>
            <Link href="/account/orders" className="flex items-center gap-1 text-[12.5px] font-semibold text-brand-600 hover:underline">
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-ink-200 p-8 text-center">
              <Package className="mx-auto h-7 w-7 text-ink-300" />
              <p className="mt-2 text-[13px] font-semibold text-ink-700">No orders yet</p>
              <p className="text-[12px] text-ink-400">Your first order is waiting to happen.</p>
              <Link href="/products" className="btn btn-primary btn-sm mt-4">
                Start shopping
              </Link>
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-ink-100">
              {recentOrders.map((order) => (
                <li key={order.id} className="flex items-center gap-3 py-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-ink-50">
                    <Package className="h-4 w-4 text-ink-500" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link href={`/orders/${order.reference}`} className="text-[13px] font-semibold text-ink-900 hover:text-brand-600">
                      {order.reference}
                    </Link>
                    <p className="text-[11.5px] text-ink-400">
                      {formatDate(order.placed_at)} · {formatMoney(order.total)}
                    </p>
                  </div>
                  <StatusPill status={order.status} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-ink-100 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[15px] font-bold text-ink-900">Notifications</h2>
            <Link href="/account/notifications" className="text-[12.5px] font-semibold text-brand-600 hover:underline">
              All
            </Link>
          </div>
          {notifications.length === 0 ? (
            <p className="mt-4 text-[12.5px] text-ink-400">You’re all caught up.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {notifications.map((notification) => (
                <li key={notification.id} className="flex gap-2.5">
                  <span className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${notification.is_read ? "bg-ink-200" : "bg-brand-500"}`} />
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-semibold text-ink-900">{notification.title}</p>
                    <p className="line-clamp-2 text-[11.5px] leading-4 text-ink-500">{notification.body}</p>
                    <p className="mt-0.5 text-[10.5px] text-ink-400">{formatDate(notification.created_at, "relative")}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="relative overflow-hidden rounded-2xl bg-ink-900 p-6">
        <div className="absolute inset-0 bg-grid opacity-30" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-400">Morgan Deals perk</p>
            <h2 className="mt-1.5 font-display text-xl font-extrabold text-white">
              Free delivery on orders over GH₵500
            </h2>
            <p className="mt-1 text-[12.5px] text-white/60">
              Automatically applied at checkout — no code needed.
            </p>
          </div>
          <Image
            src="/images/brand/ako-rider.jpg"
            alt=""
            width={120}
            height={80}
            className="hidden h-20 w-32 rounded-xl object-cover sm:block"
          />
        </div>
      </section>
    </div>
  );
}
