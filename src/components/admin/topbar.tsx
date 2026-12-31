"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Bell, ExternalLink, Loader2, Search, Store } from "lucide-react";
import { cn, initials } from "@/lib/utils";

export function AdminTopbar({
  userName,
  role,
  pendingOrders,
  hubtelMode,
  akoMode,
  keyEnvironment,
}: {
  userName: string;
  role: string;
  pendingOrders: number;
  hubtelMode: string;
  akoMode: string;
  /** "test" when either provider is running on sandbox keys. */
  keyEnvironment: "test" | "live" | null;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);

  function search(event: React.FormEvent) {
    event.preventDefault();
    if (!query.trim()) return;
    const trimmed = query.trim();
    if (/^MD-/i.test(trimmed)) router.push(`/admin/orders/${trimmed.toUpperCase()}`);
    else router.push(`/admin/products?q=${encodeURIComponent(trimmed)}`);
  }

  async function logout() {
    setBusy(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  const sandbox = hubtelMode !== "live" || akoMode !== "live";
  const usingTestKeys = !sandbox && keyEnvironment === "test";

  return (
    <div className="sticky top-0 z-20 border-b border-ink-100 bg-white/90 backdrop-blur-xl">
      <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
        <form onSubmit={search} className="relative hidden max-w-sm flex-1 sm:block">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search orders (MD-…), products…"
            className="h-9 w-full rounded-lg border border-ink-200 bg-ink-50/60 pl-9 pr-3 text-[12.5px] placeholder:text-ink-400 focus:border-brand-500 focus:bg-white"
          />
        </form>

        <div className="ml-auto flex items-center gap-2">
          {sandbox && (
            <Link
              href="/admin/integrations"
              className="hidden items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wide text-amber-700 ring-1 ring-inset ring-amber-200 sm:flex"
            >
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500" /> Sandbox mode
            </Link>
          )}

          {usingTestKeys && (
            <Link
              href="/admin/integrations"
              className="hidden items-center gap-1.5 rounded-full bg-sky-50 px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wide text-sky-700 ring-1 ring-inset ring-sky-200 sm:flex"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-sky-500" /> Test keys
            </Link>
          )}

          <Link
            href="/admin/orders?status=PROCESSING"
            className="relative grid h-9 w-9 place-items-center rounded-lg text-ink-500 hover:bg-ink-50"
            aria-label="Pending orders"
          >
            <Bell className="h-4 w-4" />
            {pendingOrders > 0 && (
              <span className="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-brand-500 px-1 text-[9px] font-bold text-white">
                {pendingOrders > 9 ? "9+" : pendingOrders}
              </span>
            )}
          </Link>

          <Link
            href="/"
            className="hidden h-9 items-center gap-1.5 rounded-lg px-2.5 text-[12px] font-medium text-ink-600 hover:bg-ink-50 sm:flex"
          >
            <Store className="h-3.5 w-3.5" /> Storefront
          </Link>

          <div className="flex items-center gap-2 rounded-lg border border-ink-100 px-1.5 py-1">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-ink-900 text-[10px] font-bold text-white">
              {initials(userName.split(" ")[0], userName.split(" ")[1])}
            </span>
            <div className="hidden sm:block">
              <p className="max-w-[120px] truncate text-[11.5px] font-semibold leading-tight text-ink-900">{userName}</p>
              <p className="text-[9.5px] uppercase tracking-wide text-ink-400">{role.replace("_", " ")}</p>
            </div>
            <button
              onClick={logout}
              disabled={busy}
              className={cn("grid h-6 w-6 place-items-center rounded-md text-ink-400 hover:bg-ink-50 hover:text-rose-500")}
              aria-label="Sign out"
            >
              {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <ExternalLink className="h-3 w-3" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
