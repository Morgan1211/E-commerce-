import { Mail, Phone, ShieldCheck, UserX } from "lucide-react";
import { AdminPageHeader, Panel, StatCard, TableShell, Td, Th } from "@/components/admin/ui";
import { getCustomerStats, getKpis } from "@/lib/services/analytics";
import { query } from "@/lib/db";
import { formatDate, formatMoney, initials } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default function AdminCustomersPage() {
  const customers = getCustomerStats(50);
  const kpis = getKpis(30);
  const totals = query<{ count: number }>("SELECT COUNT(*) as count FROM users WHERE role = 'CUSTOMER'");

  return (
    <div>
      <AdminPageHeader
        title="Customers"
        description="Everyone who has shopped or registered on Morgan Deals"
        breadcrumb={[{ label: "Admin", href: "/admin" }, { label: "Customers" }]}
      />

      <div className="mb-3 grid gap-3 sm:grid-cols-3">
        <StatCard label="Registered customers" value={String(totals[0]?.count ?? 0)} icon={UserX} tone="sky" />
        <StatCard label="Active buyers (30d)" value={String(kpis.customers)} icon={ShieldCheck} tone="mint" />
        <StatCard label="Average order value" value={formatMoney(kpis.aov, { decimals: false })} icon={Mail} tone="brand" />
      </div>

      <Panel title="Customer directory" description="Sorted by lifetime spend">
        <TableShell>
          <thead>
            <tr>
              <Th>Customer</Th>
              <Th>Contact</Th>
              <Th>Orders</Th>
              <Th>Lifetime spend</Th>
              <Th>Last order</Th>
              <Th>Joined</Th>
            </tr>
          </thead>
          <tbody>
            {customers.map((customer) => (
              <tr key={customer.id} className="hover:bg-ink-50/50">
                <Td>
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-ink-100 text-[10px] font-bold text-ink-600">
                      {initials(customer.name.split(" ")[0], customer.name.split(" ")[1])}
                    </span>
                    <div>
                      <p className="font-medium text-ink-900">{customer.name}</p>
                      <p className="text-[10px] uppercase tracking-wide text-ink-400">
                        {customer.role.toLowerCase()} · {customer.status.toLowerCase()}
                      </p>
                    </div>
                  </div>
                </Td>
                <Td className="text-[11px]">
                  <p className="flex items-center gap-1.5 text-ink-600">
                    <Mail className="h-3 w-3 text-ink-300" /> {customer.email}
                  </p>
                  <p className="flex items-center gap-1.5 text-ink-500">
                    <Phone className="h-3 w-3 text-ink-300" /> {customer.phone ?? "—"}
                  </p>
                </Td>
                <Td className="font-semibold text-ink-900">{customer.orders}</Td>
                <Td className="font-semibold text-ink-900">{formatMoney(customer.spent)}</Td>
                <Td className="text-[11px] text-ink-500">{customer.last_order ? formatDate(customer.last_order) : "—"}</Td>
                <Td className="text-[11px] text-ink-500">{formatDate(customer.created_at)}</Td>
              </tr>
            ))}
          </tbody>
        </TableShell>
      </Panel>
    </div>
  );
}
