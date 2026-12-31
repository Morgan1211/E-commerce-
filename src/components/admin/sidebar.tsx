"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BarChart3,
  Boxes,
  ChevronLeft,
  ClipboardList,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Percent,
  Plug,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Star,
  TicketPercent,
  Truck,
  Users,
  X,
  CreditCard,
} from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { cn, initials } from "@/lib/utils";

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: string;
}

const SECTIONS = [
  {
    title: "Overview",
    links: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
      { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
    ],
  },
  {
    title: "Commerce",
    links: [
      { href: "/admin/orders", label: "Orders", icon: ClipboardList },
      { href: "/admin/products", label: "Products", icon: Boxes },
      { href: "/admin/categories", label: "Categories", icon: ShoppingBag },
      { href: "/admin/customers", label: "Customers", icon: Users },
      { href: "/admin/reviews", label: "Reviews", icon: Star },
      { href: "/admin/coupons", label: "Coupons", icon: TicketPercent },
    ],
  },
  {
    title: "Operations",
    links: [
      { href: "/admin/deliveries", label: "Deliveries", icon: Truck },
      { href: "/admin/payments", label: "Payments", icon: CreditCard },
    ],
  },
  {
    title: "Super admin",
    links: [
      { href: "/admin/integrations", label: "Integrations", icon: Plug, minRole: "ADMIN" },
      { href: "/admin/users", label: "Team & roles", icon: ShieldCheck, minRole: "SUPER_ADMIN" },
      { href: "/admin/audit", label: "Audit log", icon: Percent, minRole: "SUPER_ADMIN" },
      { href: "/admin/settings", label: "Store settings", icon: Settings, minRole: "SUPER_ADMIN" },
    ],
  },
] as const;

const RANK: Record<string, number> = { CUSTOMER: 1, STAFF: 2, ADMIN: 3, SUPER_ADMIN: 4 };

export function AdminSidebar({ user }: { user: AdminUser }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  const nav = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-4 py-4">
        <Logo variant="light" />
        <button
          onClick={() => setOpen(false)}
          className="grid h-8 w-8 place-items-center rounded-lg text-white/50 hover:text-white lg:hidden"
          aria-label="Close menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mx-3 mb-3 rounded-xl bg-white/5 px-3 py-2.5 ring-1 ring-inset ring-white/10">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/40">Signed in as</p>
        <div className="mt-1.5 flex items-center gap-2">
          <span className="grid h-7 w-7 place-items-center rounded-full bg-brand-500 text-[10px] font-bold text-white">
            {initials(user.name.split(" ")[0], user.name.split(" ")[1])}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[12px] font-semibold text-white">{user.name}</p>
            <p className="truncate text-[10px] text-white/40">{user.role.replace("_", " ")}</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-4 overflow-auto px-3 pb-4">
        {SECTIONS.map((section) => {
          const links = section.links.filter(
            (link) => !("minRole" in link) || RANK[user.role] >= RANK[link.minRole as string],
          );
          if (links.length === 0) return null;
          return (
            <div key={section.title}>
              <p className="mb-1.5 px-2 text-[9.5px] font-bold uppercase tracking-[0.16em] text-white/30">
                {section.title}
              </p>
              <div className="space-y-0.5">
                {links.map((link) => {
                  const active =
                    "exact" in link && link.exact
                      ? pathname === link.href
                      : pathname === link.href || pathname.startsWith(`${link.href}/`);
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      className={cn(
                        "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12.5px] font-medium transition-colors",
                        active
                          ? "bg-brand-500 text-white shadow-[0_8px_20px_-10px_rgba(255,90,0,.9)]"
                          : "text-white/60 hover:bg-white/5 hover:text-white",
                      )}
                    >
                      <link.icon className="h-3.5 w-3.5" />
                      {link.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3">
        <Link
          href="/"
          className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-[12px] font-medium text-white/60 hover:bg-white/5 hover:text-white"
        >
          <ExternalLink className="h-3.5 w-3.5" /> View storefront
        </Link>
        <button
          onClick={logout}
          className="mt-0.5 flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[12px] font-medium text-rose-300 hover:bg-rose-500/10"
        >
          <LogOut className="h-3.5 w-3.5" /> Sign out
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-ink-100 bg-white px-4 py-3 lg:hidden">
        <button
          onClick={() => setOpen(true)}
          className="grid h-9 w-9 place-items-center rounded-lg bg-ink-50 text-ink-700"
          aria-label="Open admin menu"
        >
          <Menu className="h-4 w-4" />
        </button>
        <Logo compact />
        <Link href="/" className="text-[11.5px] font-medium text-ink-500">
          Storefront
        </Link>
      </div>

      <aside className="hidden w-[236px] shrink-0 bg-ink-950 lg:block">
        <div className="sticky top-0 h-screen">{nav}</div>
      </aside>

      {open && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div className="absolute inset-0 bg-ink-950/60 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[84%] max-w-xs bg-ink-950">{nav}</div>
        </div>
      )}
    </>
  );
}

export function AdminBackLink({ href = "/admin", label = "Back to dashboard" }: { href?: string; label?: string }) {
  return (
    <Link href={href} className="mb-3 inline-flex items-center gap-1.5 text-[12px] text-ink-500 hover:text-ink-900">
      <ChevronLeft className="h-3.5 w-3.5" /> {label}
    </Link>
  );
}
