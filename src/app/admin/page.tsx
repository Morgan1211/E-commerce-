import Link from "next/link";
import Image from "next/image";
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  Boxes,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  PlusCircle,
  ShoppingBag,
  TrendingUp,
  Truck,
  Users,
  Zap,
} from "lucide-react";
import { AdminPageHeader, Panel, StatCard, TableShell, Td, Th } from "@/components/admin/ui";
import { RevenueChart } from "@/components/admin/revenue-chart";
import { StatusPill } from "@/components/ui/status-pill";
import {
  getChannelBreakdown,
  getConversionFunnel,
  getKpis,
  getLowStockProducts,
  getRecentOrders,
  getRevenueSeries,
  getStatusBreakdown,
  getTopProducts,
} from "@/lib/services/analytics";
import { getHubtelConfig, getAkoConfig } from "@/lib/settings";
import { formatDate, formatMoney, formatNumber, paymentChannelMeta, statusLabel } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const kpis = getKpis(30);
  const series = getRevenueSeries(30);
  const previous = getRevenueSeries(60).slice(0, 30);
  const recentOrders = getRecentOrders(6);
  const topProducts = getTopProducts(5);
  const lowStock = getLowStockProducts(6);
  const statusBreakdown = getStatusBreakdown();
  const channels = getChannelBreakdown();
  const funnel = getConversionFunnel();
  const hubtel = getHubtelConfig();
  const ako = getAkoConfig();

  const totalStatus = statusBreakdown.reduce((sum, row) => sum + row.count, 0) || 1;

  return (
    <div>
      <AdminPageHeader
        title="Dashboard"
        description={`Last 30 days · ${formatDate(new Date(), "long")}`}
        breadcrumb={[{ label: "Admin" }, { label: "Dashboard" }]}
        actions={
          <>
            <Link href="/admin/products/new" className="btn btn-primary btn-sm">
              <PlusCircle className="h-3.5 w-3.5" /> New product
            </Link>
            <Link href="/admin/orders" className="btn btn-outline btn-sm">
              <ClipboardList className="h-3.5 w-3.5" /> Orders
            </Link>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Revenue (30 days)"
          value={formatMoney(kpis.revenue, { compact: true })}
          delta={kpis.revenuePrev}
          icon={Banknote}
          tone="brand"
          hint={`vs ${formatMoney(kpis.revenue - kpis.revenue * (kpis.revenuePrev / 100), { compact: true })} previous`}
        />
        <StatCard
          label="Paid orders"
          value={formatNumber(kpis.orders)}
          delta={kpis.ordersPrev}
          icon={ShoppingBag}
          tone="mint"
          hint={`${kpis.pendingOrders} still in progress`}
        />
        <StatCard
          label="Customers"
          value={formatNumber(kpis.customers)}
          delta={kpis.customersPrev}
          icon={Users}
          tone="sky"
          hint="Unique buyers this period"
        />
        <StatCard
          label="Average order value"
          value={formatMoney(kpis.aov, { decimals: false })}
          delta={kpis.aovPrev}
          icon={TrendingUp}
          tone="violet"
          hint="Across paid orders"
        />
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-[1.6fr_1fr]">
        <Panel
          title="Revenue & order trend"
          description="Solid line is the current period, dashed is the previous period"
        >
          <RevenueChart data={series} previous={previous} />
        </Panel>

        <div className="grid gap-3">
          <Panel title="Order pipeline" description="Live fulfilment distribution">
            <ul className="space-y-2">
              {statusBreakdown.slice(0, 6).map((row) => (
                <li key={row.status}>
                  <div className="mb-1 flex items-center justify-between text-[11.5px]">
                    <span className="text-ink-600">{statusLabel(row.status)}</span>
                    <span className="font-semibold text-ink-900">{row.count}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-ink-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-600"
                      style={{ width: `${(row.count / totalStatus) * 100}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Checkout funnel">
            <div className="grid grid-cols-3 gap-2 text-center">
              {[
                { label: "Placed", value: funnel.placed, icon: ClipboardList },
                { label: "Paid", value: funnel.paid, icon: CreditCard },
                { label: "Delivered", value: funnel.delivered, icon: CheckCircle2 },
              ].map((step) => (
                <div key={step.label} className="rounded-xl bg-ink-50/70 p-2.5">
                  <step.icon className="mx-auto h-3.5 w-3.5 text-ink-400" />
                  <p className="mt-1.5 font-display text-[17px] font-extrabold text-ink-900">{step.value}</p>
                  <p className="text-[10px] text-ink-500">{step.label}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[11px] text-ink-400">
              Payment conversion:{" "}
              <span className="font-semibold text-ink-700">
                {funnel.placed ? Math.round((funnel.paid / funnel.placed) * 100) : 0}%
              </span>{" "}
              · Delivery completion:{" "}
              <span className="font-semibold text-ink-700">
                {funnel.paid ? Math.round((funnel.delivered / funnel.paid) * 100) : 0}%
              </span>
            </p>
          </Panel>
        </div>
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-[1.6fr_1fr]">
        <Panel
          title="Recent orders"
          action={
            <Link href="/admin/orders" className="flex items-center gap-1 text-[11.5px] font-semibold text-brand-600 hover:underline">
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          }
        >
          <TableShell>
            <thead>
              <tr>
                <Th>Reference</Th>
                <Th>Customer</Th>
                <Th>Status</Th>
                <Th>Payment</Th>
                <Th className="text-right">Total</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {recentOrders.map((order) => (
                <tr key={order.id} className="hover:bg-ink-50/50">
                  <Td>
                    <Link href={`/admin/orders/${order.id}`} className="font-semibold text-ink-900 hover:text-brand-600">
                      {order.reference}
                    </Link>
                    <p className="text-[10.5px] text-ink-400">{formatDate(order.placed_at)}</p>
                  </Td>
                  <Td>{order.customer_name}</Td>
                  <Td>
                    <StatusPill status={order.status} />
                  </Td>
                  <Td>
                    <StatusPill status={order.payment_status} />
                  </Td>
                  <Td className="text-right font-semibold text-ink-900">{formatMoney(order.total)}</Td>
                  <Td className="text-right">
                    <Link href={`/admin/orders/${order.id}`} className="text-brand-600 hover:underline">
                      Open
                    </Link>
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        </Panel>

        <div className="grid gap-3">
          <Panel
            title="Top products"
            action={
              <Link href="/admin/products" className="text-[11.5px] font-semibold text-brand-600 hover:underline">
                All
              </Link>
            }
          >
            <ul className="space-y-2.5">
              {topProducts.map((product, index) => (
                <li key={product.slug} className="flex items-center gap-2.5">
                  <span className="w-3 text-[11px] font-bold text-ink-300">{index + 1}</span>
                  <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-ink-100">
                    <Image src={product.image} alt="" fill sizes="36px" className="object-contain p-1" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-[11.5px] font-medium text-ink-800">{product.name}</p>
                    <p className="text-[10px] text-ink-400">{product.units} units sold</p>
                  </div>
                  <p className="text-[11.5px] font-semibold text-ink-900">
                    {formatMoney(product.revenue, { compact: true })}
                  </p>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Low stock alerts" description={`${kpis.lowStock} products need attention`}>
            {lowStock.length === 0 ? (
              <p className="text-[11.5px] text-ink-400">All products are well stocked.</p>
            ) : (
              <ul className="space-y-2">
                {lowStock.map((product) => {
                  let image = "/images/placeholder.png";
                  try {
                    image = (JSON.parse(product.images) as string[])[0] ?? image;
                  } catch {
                    /* ignore */
                  }
                  return (
                    <li key={product.id} className="flex items-center gap-2.5">
                      <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-md border border-ink-100">
                        <Image src={image} alt="" fill sizes="32px" className="object-contain p-0.5" />
                      </div>
                      <Link
                        href={`/admin/products/${product.id}`}
                        className="min-w-0 flex-1 truncate text-[11.5px] text-ink-700 hover:text-brand-600"
                      >
                        {product.name}
                      </Link>
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                          product.stock === 0 ? "bg-rose-50 text-rose-600" : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {product.stock} left
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </div>
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        <Panel title="Payment channels" description="Revenue by payment method">
          <ul className="space-y-2.5">
            {channels.map((channel) => (
              <li key={channel.channel} className="flex items-center justify-between">
                <span className="text-[11.5px] text-ink-600">{paymentChannelMeta(channel.channel).label}</span>
                <div className="text-right">
                  <p className="text-[11.5px] font-semibold text-ink-900">{formatMoney(channel.revenue, { compact: true })}</p>
                  <p className="text-[10px] text-ink-400">{channel.count} orders</p>
                </div>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Integration health">
          <div className="space-y-2.5">
            <IntegrationRow
              name="Hubtel payments"
              mode={hubtel.mode}
              href="/admin/integrations"
              detail={hubtel.configured ? "Live credentials loaded" : "Simulation — add credentials"}
            />
            <IntegrationRow
              name="Ako delivery"
              mode={ako.mode}
              href="/admin/integrations"
              detail={ako.configured ? "API key configured" : "Simulation — add API key"}
            />
            <div className="flex items-center justify-between rounded-xl bg-ink-50/70 px-3 py-2">
              <span className="text-[11.5px] text-ink-600">Webhook endpoint</span>
              <code className="text-[10px] text-ink-500">/api/webhooks/delivery/ako</code>
            </div>
          </div>
        </Panel>

        <Panel title="Quick actions">
          <div className="grid grid-cols-2 gap-2">
            {[
              { href: "/admin/products/new", label: "Add product", icon: Boxes },
              { href: "/admin/orders?status=PROCESSING", label: "Process orders", icon: Truck },
              { href: "/admin/coupons", label: "New coupon", icon: Zap },
              { href: "/admin/integrations", label: "Integrations", icon: CreditCard },
            ].map((action) => (
              <Link
                key={action.href}
                href={action.href}
                className="flex flex-col gap-1.5 rounded-xl border border-ink-100 p-3 transition-colors hover:border-brand-200 hover:bg-brand-50/40"
              >
                <action.icon className="h-4 w-4 text-brand-500" />
                <span className="text-[11.5px] font-semibold text-ink-800">{action.label}</span>
              </Link>
            ))}
          </div>
          {kpis.outOfStock > 0 && (
            <div className="mt-3 flex items-start gap-2 rounded-xl bg-rose-50 px-3 py-2.5">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
              <p className="text-[11px] leading-4 text-rose-700">
                {kpis.outOfStock} product{kpis.outOfStock === 1 ? " is" : "s are"} out of stock and hidden from
                shoppers.
              </p>
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}

function IntegrationRow({
  name,
  mode,
  detail,
  href,
}: {
  name: string;
  mode: string;
  detail: string;
  href: string;
}) {
  const live = mode === "live";
  return (
    <Link href={href} className="flex items-center justify-between rounded-xl border border-ink-100 px-3 py-2 hover:bg-ink-50/60">
      <div className="flex items-center gap-2">
        <span className={`h-1.5 w-1.5 rounded-full ${live ? "bg-mint-500" : "bg-amber-500"}`} />
        <div>
          <p className="text-[11.5px] font-semibold text-ink-900">{name}</p>
          <p className="text-[10px] text-ink-400">{detail}</p>
        </div>
      </div>
      <span
        className={`rounded-full px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wide ${
          live ? "bg-mint-50 text-mint-700" : "bg-amber-50 text-amber-700"
        }`}
      >
        {live ? "Live" : "Sandbox"}
      </span>
    </Link>
  );
}
