import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { query } from "@/lib/db";
import { markNotificationsReadAction } from "@/app/account/actions";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const user = await requireUser();
  const notifications = query<{
    id: number;
    title: string;
    body: string;
    link: string | null;
    is_read: number;
    created_at: string;
    type: string;
  }>("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50", [user.id]);

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink-900">Notifications</h1>
          <p className="mt-1 text-[13px] text-ink-500">Order updates and account alerts.</p>
        </div>
        {notifications.some((item) => !item.is_read) && (
          <form action={markNotificationsReadAction}>
            <button className="btn btn-outline btn-sm">
              <CheckCheck className="h-3.5 w-3.5" /> Mark all read
            </button>
          </form>
        )}
      </div>

      <div className="mt-4">
        {notifications.length === 0 ? (
          <EmptyState icon={Bell} title="No notifications" description="Order updates will appear here." />
        ) : (
          <ul className="space-y-2">
            {notifications.map((notification) => (
              <li
                key={notification.id}
                className={`rounded-2xl border p-4 ${notification.is_read ? "border-ink-100 bg-white" : "border-brand-100 bg-brand-50/40"}`}
              >
                <div className="flex items-start gap-3">
                  <span className={`mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-lg ${notification.is_read ? "bg-ink-50" : "bg-brand-100"}`}>
                    <Bell className={`h-3.5 w-3.5 ${notification.is_read ? "text-ink-400" : "text-brand-600"}`} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold text-ink-900">{notification.title}</p>
                    <p className="mt-0.5 text-[12px] leading-5 text-ink-600">{notification.body}</p>
                    <div className="mt-1 flex items-center gap-3">
                      <span className="text-[10.5px] text-ink-400">{formatDate(notification.created_at, "relative")}</span>
                      {notification.link && (
                        <Link href={notification.link} className="text-[11px] font-semibold text-brand-600 hover:underline">
                          View
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
