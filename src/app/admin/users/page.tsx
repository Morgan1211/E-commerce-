import { ShieldCheck, UserCheck, UserX } from "lucide-react";
import { AdminPageHeader, Panel, TableShell, Td, Th } from "@/components/admin/ui";
import { InviteTeamForm } from "@/components/admin/forms";
import { query } from "@/lib/db";
import { toggleUserStatusAction, updateUserRoleAction } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/auth/session";
import { formatDate, initials } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const actor = await requireAdmin("SUPER_ADMIN");
  const users = query<{
    id: number;
    email: string;
    first_name: string;
    last_name: string;
    role: string;
    status: string;
    created_at: string;
    last_login_at: string | null;
  }>("SELECT * FROM users ORDER BY CASE role WHEN 'SUPER_ADMIN' THEN 1 WHEN 'ADMIN' THEN 2 WHEN 'STAFF' THEN 3 ELSE 4 END, created_at ASC");

  return (
    <div>
      <AdminPageHeader
        title="Team & roles"
        description="Super-admin only. Manage staff access and account status."
        breadcrumb={[{ label: "Admin", href: "/admin" }, { label: "Team" }]}
      />

      <div className="grid gap-3 xl:grid-cols-[1fr_360px]">
        <Panel title="All users" description={`${users.length} accounts`}>
          <TableShell>
            <thead>
              <tr>
                <Th>User</Th>
                <Th>Role</Th>
                <Th>Status</Th>
                <Th>Last login</Th>
                <Th>Joined</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-ink-50/50">
                  <Td>
                    <div className="flex items-center gap-2.5">
                      <span className="grid h-8 w-8 place-items-center rounded-full bg-ink-900 text-[10px] font-bold text-white">
                        {initials(user.first_name, user.last_name)}
                      </span>
                      <div>
                        <p className="font-medium text-ink-900">
                          {user.first_name} {user.last_name}
                          {user.id === actor.id && <span className="ml-1.5 text-[9px] font-bold uppercase text-brand-500">you</span>}
                        </p>
                        <p className="text-[10px] text-ink-400">{user.email}</p>
                      </div>
                    </div>
                  </Td>
                  <Td>
                    <form action={updateUserRoleAction} className="flex items-center gap-1">
                      <input type="hidden" name="userId" value={user.id} />
                      <select
                        name="role"
                        defaultValue={user.role}
                        disabled={user.id === actor.id}
                        className="h-7 rounded-md border border-ink-200 px-1 text-[10.5px] font-semibold"
                      >
                        <option value="CUSTOMER">Customer</option>
                        <option value="STAFF">Staff</option>
                        <option value="ADMIN">Admin</option>
                        <option value="SUPER_ADMIN">Super admin</option>
                      </select>
                      <button
                        disabled={user.id === actor.id}
                        className="rounded-md bg-ink-100 px-1.5 py-1 text-[9.5px] font-bold text-ink-600 hover:bg-ink-200 disabled:opacity-40"
                      >
                        SET
                      </button>
                    </form>
                  </Td>
                  <Td>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[9.5px] font-bold uppercase ${
                        user.status === "ACTIVE" ? "bg-mint-50 text-mint-700" : "bg-rose-50 text-rose-600"
                      }`}
                    >
                      {user.status}
                    </span>
                  </Td>
                  <Td className="text-[10.5px] text-ink-500">{user.last_login_at ? formatDate(user.last_login_at, "relative") : "Never"}</Td>
                  <Td className="text-[10.5px] text-ink-500">{formatDate(user.created_at)}</Td>
                  <Td>
                    <form action={toggleUserStatusAction}>
                      <input type="hidden" name="userId" value={user.id} />
                      <button
                        disabled={user.id === actor.id}
                        className="text-ink-400 hover:text-rose-500 disabled:opacity-30"
                        aria-label={user.status === "ACTIVE" ? "Suspend user" : "Reactivate user"}
                      >
                        {user.status === "ACTIVE" ? <UserX className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
                      </button>
                    </form>
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        </Panel>

        <div className="space-y-3">
          <Panel title="Add team member" description="Creates an account with immediate access">
            <InviteTeamForm />
          </Panel>
          <Panel title="Role permissions">
            <ul className="space-y-2 text-[11px] leading-4 text-ink-600">
              <li className="flex gap-2">
                <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0 text-brand-500" />
                <span><b>Staff</b> — orders, deliveries, review moderation.</span>
              </li>
              <li className="flex gap-2">
                <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0 text-mint-500" />
                <span><b>Admin</b> — everything staff can do, plus products, categories, coupons, refunds.</span>
              </li>
              <li className="flex gap-2">
                <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0 text-violet-500" />
                <span><b>Super admin</b> — store settings, integration keys, team management, audit log.</span>
              </li>
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}
