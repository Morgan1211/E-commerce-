import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { AccountNav } from "@/components/account/account-nav";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { initials } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  return (
    <div className="container-page py-5">
      <Breadcrumbs items={[{ label: "My account" }]} />

      <div className="mt-4 grid gap-6 lg:grid-cols-[248px_1fr]">
        <aside className="lg:sticky lg:top-32 lg:self-start">
          <div className="rounded-2xl border border-ink-100 bg-white p-4">
            <div className="flex items-center gap-3 border-b border-ink-100 pb-4">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-ink-900 text-[13px] font-bold text-white">
                {initials(user.first_name, user.last_name)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[13px] font-bold text-ink-900">
                  {user.first_name} {user.last_name}
                </p>
                <p className="truncate text-[11px] text-ink-400">{user.email}</p>
              </div>
            </div>
            <AccountNav />
          </div>

          <div className="mt-3 rounded-2xl border border-ink-100 bg-gradient-to-br from-ink-900 to-ink-800 p-4 text-white">
            <p className="text-[11px] font-bold uppercase tracking-wider text-white/50">Need help?</p>
            <p className="mt-1.5 text-[12.5px] leading-5 text-white/80">
              Our support team replies within minutes, 7 days a week.
            </p>
            <Link href="/help" className="btn btn-sm mt-3 bg-white text-ink-900 hover:bg-white/90">
              Visit help centre
            </Link>
          </div>
        </aside>

        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
