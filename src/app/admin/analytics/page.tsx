import { Banknote, ShoppingBag, TrendingUp, Users } from "lucide-react";
import { AdminPageHeader, Panel, StatCard, TableShell, Td, Th } from "@/components/admin/ui";
import { RevenueChart } from "@/components/admin/revenue-chart";
import {
  getChannelBreakdown,
  getKpis,
  getRevenueSeries,
  getStatusBreakdown,
  getTopCategories,
  getTopProducts,
  getConversionFunnel,
} from "@/lib/services/analytics";
import { formatMoney, formatNumber, paymentChannelMeta, statusLabel } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default function AdminAnalyticsPage() {
  const kpis = getKpis(30);
  const series = getRevenueSeries(30);
  const previous = getRevenueSeries(60).slice(0, 30);
  const channels = getChannelBreakdown();
  const statuses = getStatusBreakdown();
  const topProducts = getTopProducts(8);
  const topCategories = getTopCategories(6);
  const funnel = getConversionFunnel();

  const channelTotal = channels.reduce((sum, row) => sum + row.revenue, 0) || 1;
  const categoryTotal = topCategories.reduce((sum, row) => sum + row.revenue, 0) || 1;

  return (
    <div>
      <AdminPageHeader
        title="Analytics"
        description="Revenue, conversion and product performance for the last 30 days"
        breadcrumb={[{ label: "Admin", href: "/admin" }, { label: "Analytics" }]}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Revenue" value={formatMoney(kpis.revenue, { compact: true })} delta={kpis.revenuePrev} icon={Banknote} tone="brand" />
        <StatCard label="Orders" value={formatNumber(kpis.orders)} delta={kpis.ordersPrev} icon={ShoppingBag} tone="mint" />
        <StatCard label="Customers" value={formatNumber(kpis.customers)} delta={kpis.customersPrev} icon={Users} tone="sky" />
        <StatCard label="AOV" value={formatMoney(kpis.aov, { decimals: false })} delta={kpis.aovPrev} icon={TrendingUp} tone="violet" />
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-[1.7fr_1fr]">
        <Panel title="Revenue trend" description="30-day view with previous-period comparison">
          <RevenueChart data={series} previous={previous} />
        </Panel>

        <div className="grid gap-3">
          <Panel title="Conversion funnel">
            {[
              { label: "Orders placed", value: funnel.placed, tone: "bg-ink-200" },
              { label: "Paid", value: funnel.paid, tone: "bg-brand-400" },
              { label: "Delivered", value: funnel.delivered, tone: "bg-mint-500" },
            ].map((step) => (
              <div key={step.label} className="mb-2.5 last:mb-0">
                <div className="mb-1 flex justify-between text-[11.5px]">
                  <span className="text-ink-600">{step.label}</span>
                  <span className="font-semibold text-ink-900">{step.value}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-ink-100">
                  <div
                    className={`h-full rounded-full ${step.tone}`}
                    style={{ width: `${funnel.placed ? (step.value / funnel.placed) * 100 : 0}%` }}
                  />
                </div>
              </div>
            ))}
            <p className="mt-3 rounded-lg bg-ink-50 px-2.5 py-2 text-[10.5px] text-ink-500">
              Payment conversion rate:{" "}
              <span className="font-bold text-ink-800">{funnel.placed ? Math.round((funnel.paid / funnel.placed) * 100) : 0}%</span>
            </p>
          </Panel>

          <Panel title="Revenue by channel">
            {channels.map((channel) => (
              <div key={channel.channel} className="mb-2 last:mb-0">
                <div className="mb-1 flex justify-between text-[11px]">
                  <span className="text-ink-600">{paymentChannelMeta(channel.channel).label}</span>
                  <span className="font-semibold text-ink-900">{formatMoney(channel.revenue, { compact: true })}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-ink-100">
                  <div className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-600" style={{ width: `${(channel.revenue / channelTotal) * 100}%` }} />
                </div>
              </div>
            ))}
          </Panel>
        </div>
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-[1.4fr_1fr]">
        <Panel title="Top products by revenue">
          <TableShell>
            <thead>
              <tr>
                <Th>#</Th>
                <Th>Product</Th>
                <Th>Units</Th>
                <Th className="text-right">Revenue</Th>
              </tr>
            </thead>
            <tbody>
              {topProducts.map((product, index) => (
                <tr key={product.slug}>
                  <Td className="w-6 text-ink-400">{index + 1}</Td>
                  <Td className="font-medium text-ink-900">{product.name}</Td>
                  <Td>{product.units}</Td>
                  <Td className="text-right font-semibold text-ink-900">{formatMoney(product.revenue)}</Td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        </Panel>

        <div className="grid gap-3">
          <Panel title="Category performance">
            {topCategories.map((category) => (
              <div key={category.name} className="mb-2 last:mb-0">
                <div className="mb-1 flex justify-between text-[11px]">
                  <span className="text-ink-600">{category.name}</span>
                  <span className="font-semibold text-ink-900">{formatMoney(category.revenue, { compact: true })}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-ink-100">
                  <div className="h-full rounded-full bg-mint-500" style={{ width: `${(category.revenue / categoryTotal) * 100}%` }} />
                </div>
              </div>
            ))}
          </Panel>

          <Panel title="Orders by status">
            <ul className="grid grid-cols-2 gap-1.5">
              {statuses.slice(0, 8).map((row) => (
                <li key={row.status} className="flex items-center justify-between rounded-lg bg-ink-50/70 px-2 py-1.5">
                  <span className="text-[10.5px] text-ink-600">{statusLabel(row.status)}</span>
                  <span className="text-[11px] font-bold text-ink-900">{row.count}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}
