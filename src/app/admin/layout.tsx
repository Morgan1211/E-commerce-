import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/session";
import { AdminSidebar } from "@/components/admin/sidebar";
import { AdminTopbar } from "@/components/admin/topbar";
import { getHubtelConfig, getAkoConfig } from "@/lib/settings";
import { queryOne } from "@/lib/db";

export const metadata: Metadata = {
  title: { default: "Admin console", template: "%s · Morgan Deals Admin" },
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin("STAFF");
  const hubtel = getHubtelConfig();
  const ako = getAkoConfig();
  const pending = queryOne<{ count: number }>(
    "SELECT COUNT(*) as count FROM orders WHERE status NOT IN ('DELIVERED','CANCELLED','REFUNDED')",
  );

  return (
    <div className="flex min-h-screen bg-ink-50/60">
      <AdminSidebar
        user={{
          id: user.id,
          name: `${user.first_name} ${user.last_name}`,
          email: user.email,
          role: user.role,
        }}
      />
      <div className="min-w-0 flex-1">
        <AdminTopbar
          userName={`${user.first_name} ${user.last_name}`}
          role={user.role}
          pendingOrders={pending?.count ?? 0}
          hubtelMode={hubtel.mode}
          akoMode={ako.mode}
          keyEnvironment={hubtel.environment === "test" || ako.environment === "test" ? "test" : hubtel.environment ?? ako.environment}
        />
        <div className="mx-auto w-full max-w-[1400px] px-4 py-5 sm:px-6">{children}</div>
      </div>
    </div>
  );
}
