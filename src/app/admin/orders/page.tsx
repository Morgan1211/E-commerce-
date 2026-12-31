import Link from "next/link";
import { Search } from "lucide-react";
import { AdminPageHeader, Panel, TableShell, Td, Th } from "@/components/admin/ui";
import { StatusPill } from "@/components/ui/status-pill";
import { listOrders } from "@/lib/services/orders";
import { formatDate, formatMoney, paymentChannelMeta, statusLabel } from "@/lib/utils";

export const dynamic = "force-dynamic";

const TABS = [
  { value: "ALL", label: "All" },
  { value: "PENDING_PAYMENT", label: "Pending payment" },
  { value: "PROCESSING", label: "Processing" },
  { value: "AWAITING_PICKUP", label: "Awaiting pickup" },
  { value: "IN_TRANSIT", label: "In transit" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "CANCELLED", label: "Cancelled" },
];

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; page?: string }>;
}) {
  const params = await searchParams;
  const status = params.status ?? "ALL";
  const page = Number(params.page ?? 1);
  const result = listOrders({ status, search: params.q, page, perPage: 20 });

  return (
    <div>
      <AdminPageHeader
        title="Orders"
        description={`${result.total} orders · manage payment, fulfilment and delivery`}
        breadcrumb={[{ label: "Admin", href: "/admin" }, { label: "Orders" }]}
        actions={
          <form action="/admin/orders" className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
              <input
                name="q"
                defaultValue={params.q ?? ""}
                placeholder="Search reference, name, phone…"
                className="h-9 w-64 rounded-lg border border-ink-200 pl-9 pr-3 text-[12px]"
              />
            </div>
            {status !== "ALL" && <input type="hidden" name="status" value={status} />}
            <button className="btn btn-dark btn-sm">Search</button>
          </form>
        }
      />

      <div className="mb-3 flex flex-wrap gap-1.5">
        {TABS.map((tab) => (
          <Link
            key={tab.value}
            href={`/admin/orders${tab.value === "ALL" ? "" : `?status=${tab.value}`}`}
            className={`rounded-lg px-3 py-1.5 text-[11.5px] font-semibold transition-colors ${
              status === tab.value ? "bg-ink-900 text-white" : "bg-white text-ink-600 ring-1 ring-inset ring-ink-200 hover:bg-ink-50"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      <Panel>
        <TableShell>
          <thead>
            <tr>
              <Th>Order</Th>
              <Th>Customer</Th>
              <Th>Channel</Th>
              <Th>Status</Th>
              <Th>Payment</Th>
              <Th className="text-right">Total</Th>
              <Th />
            </tr>
          </thead>
          <tbody>
            {result.orders.length === 0 && (
              <tr>
                <Td className="py-10 text-center text-ink-400">No orders match this filter.</Td>
              </tr>
            )}
            {result.orders.map((order) => (
              <tr key={order.id} className="hover:bg-ink-50/50">
                <Td>
                  <Link href={`/admin/orders/${order.id}`} className="font-semibold text-ink-900 hover:text-brand-600">
                    {order.reference}
                  </Link>
                  <p className="text-[10.5px] text-ink-400">{formatDate(order.placed_at, "long")}</p>
                </Td>
                <Td>
                  <p className="font-medium text-ink-800">{order.customer_name}</p>
                  <p className="text-[10.5px] text-ink-400">{order.customer_phone}</p>
                </Td>
                <Td className="text-[11.5px]">{paymentChannelMeta(order.payment_channel).label}</Td>
                <Td>
                  <StatusPill status={order.status} />
                </Td>
                <Td>
                  <StatusPill status={order.payment_status} />
                </Td>
                <Td className="text-right font-semibold text-ink-900">{formatMoney(order.total)}</Td>
                <Td className="text-right">
                  <Link href={`/admin/orders/${order.id}`} className="text-[11.5px] font-semibold text-brand-600 hover:underline">
                    Manage
                  </Link>
                </Td>
              </tr>
            ))}
          </tbody>
        </TableShell>

        {result.totalPages > 1 && (
          <div className="mt-3 flex items-center justify-between text-[11.5px] text-ink-500">
            <span>
              Page {result.page} of {result.totalPages}
            </span>
            <div className="flex gap-2">
              {result.page > 1 && (
                <Link
                  href={`/admin/orders?${new URLSearchParams({ ...(status !== "ALL" ? { status } : {}), ...(params.q ? { q: params.q } : {}), page: String(result.page - 1) })}`}
                  className="btn btn-outline btn-sm"
                >
                  Previous
                </Link>
              )}
              {result.page < result.totalPages && (
                <Link
                  href={`/admin/orders?${new URLSearchParams({ ...(status !== "ALL" ? { status } : {}), ...(params.q ? { q: params.q } : {}), page: String(result.page + 1) })}`}
                  className="btn btn-outline btn-sm"
                >
                  Next
                </Link>
              )}
            </div>
          </div>
        )}
      </Panel>

      <p className="mt-3 text-[10.5px] text-ink-400">
        Tip: open an order to update its status, dispatch an Ako rider, cancel or refund it. Every change is
        recorded in the audit log.
      </p>
      <span className="hidden">{statusLabel(status)}</span>
    </div>
  );
}
