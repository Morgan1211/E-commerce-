import Link from "next/link";
import { Banknote, CreditCard, Percent, RotateCcw } from "lucide-react";
import { AdminPageHeader, Panel, StatCard, TableShell, Td, Th } from "@/components/admin/ui";
import { StatusPill } from "@/components/ui/status-pill";
import { query } from "@/lib/db";
import { getPaymentStats } from "@/lib/services/analytics";
import { getHubtelConfig } from "@/lib/settings";
import { formatDate, formatMoney, paymentChannelMeta } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage() {
  const payments = query<{
    id: number;
    order_id: number;
    reference: string;
    provider: string;
    channel: string;
    amount: number;
    status: string;
    client_reference: string;
    provider_reference: string | null;
    message: string | null;
    created_at: string;
  }>(
    `SELECT p.*, o.reference FROM payments p JOIN orders o ON o.id = p.order_id
     ORDER BY p.created_at DESC LIMIT 60`,
  );

  const stats = getPaymentStats();
  const hubtel = getHubtelConfig();
  const collected = stats.find((row) => row.status === "SUCCESS")?.total ?? 0;
  const pending = stats.find((row) => row.status === "PENDING");
  const refunded = stats.find((row) => row.status === "REFUNDED")?.total ?? 0;
  const failed = stats.find((row) => row.status === "FAILED");

  return (
    <div>
      <AdminPageHeader
        title="Payments"
        description={`Hubtel collections · ${hubtel.mode === "live" ? "live credentials" : "sandbox simulation"}`}
        breadcrumb={[{ label: "Admin", href: "/admin" }, { label: "Payments" }]}
        actions={
          <Link href="/admin/integrations" className="btn btn-outline btn-sm">
            <CreditCard className="h-3.5 w-3.5" /> Payment settings
          </Link>
        }
      />

      <div className="mb-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Collected (all time)" value={formatMoney(collected, { compact: true })} icon={Banknote} tone="mint" />
        <StatCard label="Pending authorisation" value={`${pending?.count ?? 0} payments`} icon={CreditCard} tone="amber" hint={formatMoney(pending?.total ?? 0)} />
        <StatCard label="Failed attempts" value={String(failed?.count ?? 0)} icon={Percent} tone="violet" />
        <StatCard label="Refunded" value={formatMoney(refunded, { compact: true })} icon={RotateCcw} tone="brand" />
      </div>

      <Panel title="Transaction log" description="Every payment attempt, newest first">
        <TableShell>
          <thead>
            <tr>
              <Th>Order</Th>
              <Th>Channel</Th>
              <Th>Amount</Th>
              <Th>Status</Th>
              <Th>Client reference</Th>
              <Th>Provider reference</Th>
              <Th>Date</Th>
            </tr>
          </thead>
          <tbody>
            {payments.map((payment) => (
              <tr key={payment.id} className="hover:bg-ink-50/50">
                <Td>
                  <Link href={`/admin/orders/${payment.order_id}`} className="font-semibold text-ink-900 hover:text-brand-600">
                    {payment.reference}
                  </Link>
                </Td>
                <Td className="text-[11px]">
                  {paymentChannelMeta(payment.channel === "mobile-money" ? "mtn-momo" : payment.channel).label}
                  <span className="ml-1 rounded bg-ink-100 px-1 py-0.5 text-[9px] font-bold uppercase text-ink-500">
                    {payment.provider}
                  </span>
                </Td>
                <Td className="font-semibold text-ink-900">{formatMoney(payment.amount)}</Td>
                <Td>
                  <StatusPill status={payment.status} />
                  {payment.message && <p className="mt-0.5 line-clamp-1 max-w-[180px] text-[9.5px] text-ink-400">{payment.message}</p>}
                </Td>
                <Td className="font-mono text-[10px] text-ink-500">{payment.client_reference}</Td>
                <Td className="font-mono text-[10px] text-ink-500">{payment.provider_reference ?? "—"}</Td>
                <Td className="text-[10.5px] text-ink-400">{formatDate(payment.created_at, "long")}</Td>
              </tr>
            ))}
          </tbody>
        </TableShell>
      </Panel>
    </div>
  );
}
