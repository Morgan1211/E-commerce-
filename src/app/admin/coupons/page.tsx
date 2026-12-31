import { Power } from "lucide-react";
import { AdminPageHeader, Panel, TableShell, Td, Th } from "@/components/admin/ui";
import { CouponForm } from "@/components/admin/forms";
import { query } from "@/lib/db";
import { toggleCouponAction } from "@/app/admin/actions";
import { formatDate, formatMoney } from "@/lib/utils";
import type { Coupon } from "@/lib/types";

export const dynamic = "force-dynamic";

export default function AdminCouponsPage() {
  const coupons = query<Coupon>("SELECT * FROM coupons ORDER BY created_at DESC");

  return (
    <div>
      <AdminPageHeader
        title="Coupons & promotions"
        description="Discount codes applied at checkout"
        breadcrumb={[{ label: "Admin", href: "/admin" }, { label: "Coupons" }]}
      />

      <div className="grid gap-3 xl:grid-cols-[1fr_400px]">
        <Panel title="All coupons" description={`${coupons.length} codes`}>
          <TableShell>
            <thead>
              <tr>
                <Th>Code</Th>
                <Th>Discount</Th>
                <Th>Conditions</Th>
                <Th>Used</Th>
                <Th>Expires</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {coupons.map((coupon) => (
                <tr key={coupon.id} className={coupon.is_active ? "" : "opacity-50"}>
                  <Td>
                    <p className="font-mono text-[12px] font-bold text-ink-900">{coupon.code}</p>
                    <p className="line-clamp-1 max-w-[180px] text-[10px] text-ink-400">{coupon.description}</p>
                  </Td>
                  <Td className="font-semibold text-ink-900">
                    {coupon.type === "PERCENT" ? `${coupon.value}%` : coupon.type === "FIXED" ? formatMoney(coupon.value) : "Free shipping"}
                  </Td>
                  <Td className="text-[11px] text-ink-500">
                    Min {formatMoney(coupon.min_subtotal, { decimals: false })}
                    {coupon.max_discount ? ` · cap ${formatMoney(coupon.max_discount, { decimals: false })}` : ""}
                  </Td>
                  <Td className="text-[11px]">
                    {coupon.used_count}
                    {coupon.usage_limit ? ` / ${coupon.usage_limit}` : ""}
                  </Td>
                  <Td className="text-[11px] text-ink-500">{coupon.expires_at ? formatDate(coupon.expires_at) : "Never"}</Td>
                  <Td>
                    <form action={toggleCouponAction}>
                      <input type="hidden" name="id" value={coupon.id} />
                      <input type="hidden" name="active" value={coupon.is_active} />
                      <button
                        className={`flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-bold ${
                          coupon.is_active ? "bg-mint-50 text-mint-700" : "bg-ink-100 text-ink-500"
                        }`}
                      >
                        <Power className="h-2.5 w-2.5" /> {coupon.is_active ? "ACTIVE" : "PAUSED"}
                      </button>
                    </form>
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        </Panel>

        <Panel title="Create coupon" description="Codes are case-insensitive at checkout">
          <CouponForm />
        </Panel>
      </div>
    </div>
  );
}
