"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  Heart,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Package,
  ShoppingCart,
  User,
  X,
  Headphones,
  Sparkles,
  Truck,
  Percent,
  Store,
} from "lucide-react";
import { useStore } from "@/components/providers/store-provider";
import { cn, initials } from "@/lib/utils";

export interface HeaderUser {
  firstName: string;
  lastName: string;
  email: string;
  role: string;
}

export interface NavCategory {
  name: string;
  slug: string;
}

export function CartButton() {
  const { cartCount, setCartOpen } = useStore();
  return (
    <button
      onClick={() => setCartOpen(true)}
      className="group relative flex items-center gap-2 rounded-xl px-2.5 py-2 transition-colors hover:bg-ink-50"
      aria-label={`Open cart with ${cartCount} items`}
    >
      <span className="relative">
        <ShoppingCart className="h-[22px] w-[22px] text-ink-800" />
        <span
          className={cn(
            "absolute -right-2 -top-2 grid min-w-[18px] place-items-center rounded-full bg-brand-500 px-1 text-[10px] font-bold text-white transition-transform",
            cartCount > 0 ? "scale-100" : "scale-0",
          )}
        >
          {cartCount > 99 ? "99+" : cartCount}
        </span>
      </span>
      <span className="hidden text-left text-[13px] font-semibold leading-tight text-ink-800 lg:block">
        Cart
        <span className="block text-[10px] font-medium text-ink-400">
          {cartCount === 0 ? "empty" : `${cartCount} item${cartCount > 1 ? "s" : ""}`}
        </span>
      </span>
    </button>
  );
}

export function AccountMenu({ user }: { user: HeaderUser | null }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const close = () => setOpen(false);
    window.addEventListener("scroll", close, { passive: true });
    return () => window.removeEventListener("scroll", close);
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setOpen(false);
    router.push("/");
    router.refresh();
  }

  if (!user) {
    return (
      <div className="hidden items-center gap-1.5 md:flex">
        <Link href="/auth/login" className="btn btn-ghost btn-sm">
          Sign in
        </Link>
        <Link href="/auth/register" className="btn btn-dark btn-sm">
          Register
        </Link>
      </div>
    );
  }

  const isStaff = ["STAFF", "ADMIN", "SUPER_ADMIN"].includes(user.role);

  return (
    <div className="relative hidden md:block">
      <button
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-2 rounded-xl px-2 py-1.5 transition-colors hover:bg-ink-50"
        aria-expanded={open}
      >
        <span className="grid h-8 w-8 place-items-center rounded-full bg-ink-900 text-[11px] font-bold text-white">
          {initials(user.firstName, user.lastName)}
        </span>
        <span className="text-left text-[13px] font-semibold leading-tight text-ink-800">
          Hi, {user.firstName}
          <span className="block text-[10px] font-medium text-ink-400">My account</span>
        </span>
        <ChevronDown className={cn("h-3.5 w-3.5 text-ink-400 transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-60 overflow-hidden rounded-2xl border border-ink-100 bg-white p-1.5 shadow-lift animate-fade-up">
            <div className="border-b border-ink-100 px-3 pb-2.5 pt-2">
              <p className="truncate text-sm font-semibold text-ink-900">
                {user.firstName} {user.lastName}
              </p>
              <p className="truncate text-xs text-ink-400">{user.email}</p>
            </div>
            <MenuItem href="/account" icon={User} label="My account" onClick={() => setOpen(false)} />
            <MenuItem href="/account/orders" icon={Package} label="My orders" onClick={() => setOpen(false)} />
            <MenuItem href="/wishlist" icon={Heart} label="Wishlist" onClick={() => setOpen(false)} />
            <MenuItem href="/track" icon={Truck} label="Track an order" onClick={() => setOpen(false)} />
            {isStaff && (
              <MenuItem
                href="/admin"
                icon={LayoutDashboard}
                label="Admin console"
                onClick={() => setOpen(false)}
                highlight
              />
            )}
            <div className="my-1 h-px bg-ink-100" />
            <button
              onClick={logout}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium text-rose-600 transition-colors hover:bg-rose-50"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function MenuItem({
  href,
  icon: Icon,
  label,
  onClick,
  highlight,
}: {
  href: string;
  icon: typeof User;
  label: string;
  onClick?: () => void;
  highlight?: boolean;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={cn(
        "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-colors",
        highlight ? "text-brand-600 hover:bg-brand-50" : "text-ink-600 hover:bg-ink-50 hover:text-ink-900",
      )}
    >
      <Icon className="h-4 w-4" /> {label}
    </Link>
  );
}

export function CategoryMenu({ categories }: { categories: NavCategory[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        className="flex h-10 items-center gap-2 rounded-lg px-3 text-[13px] font-semibold text-ink-800 transition-colors hover:bg-ink-100"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Menu className="h-4 w-4" />
        All categories
        <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-50 w-[520px] overflow-hidden rounded-2xl border border-ink-100 bg-white p-2 shadow-lift animate-fade-up">
          <div className="grid grid-cols-2 gap-0.5">
            {categories.map((category) => (
              <Link
                key={category.slug}
                href={`/category/${category.slug}`}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium text-ink-600 transition-colors hover:bg-brand-50 hover:text-brand-700"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-brand-400" />
                {category.name}
              </Link>
            ))}
          </div>
          <div className="mt-2 flex items-center justify-between rounded-xl bg-ink-900 px-4 py-3">
            <div>
              <p className="text-[13px] font-semibold text-white">Free delivery over GH₵500</p>
              <p className="text-[11px] text-white/60">Same-day dispatch in Kumasi &amp; Accra</p>
            </div>
            <Link href="/products" onClick={() => setOpen(false)} className="btn btn-primary btn-sm">
              Shop all
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export function MobileMenu({
  categories,
  user,
}: {
  categories: NavCategory[];
  user: HeaderUser | null;
}) {
  const [open, setOpen] = useState(false);
  const { cartCount, wishlist } = useStore();
  const router = useRouter();

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setOpen(false);
    router.push("/");
    router.refresh();
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="grid h-10 w-10 place-items-center rounded-xl text-ink-800 hover:bg-ink-100 lg:hidden"
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div className="absolute inset-0 bg-ink-950/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col bg-white shadow-2xl animate-fade-in">
            <div className="flex items-center justify-between border-b border-ink-100 px-4 py-4">
              {user ? (
                <div>
                  <p className="font-display text-base font-bold text-ink-900">
                    Hi, {user.firstName} 👋
                  </p>
                  <p className="text-xs text-ink-400">{user.email}</p>
                </div>
              ) : (
                <p className="font-display text-base font-bold text-ink-900">Welcome to Morgan Deals</p>
              )}
              <button
                onClick={() => setOpen(false)}
                className="grid h-9 w-9 place-items-center rounded-full bg-ink-50 text-ink-500"
                aria-label="Close menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!user && (
              <div className="flex gap-2 border-b border-ink-100 p-4">
                <Link href="/auth/login" onClick={() => setOpen(false)} className="btn btn-outline btn-md flex-1">
                  Sign in
                </Link>
                <Link href="/auth/register" onClick={() => setOpen(false)} className="btn btn-primary btn-md flex-1">
                  Register
                </Link>
              </div>
            )}

            <div className="flex-1 overflow-auto p-2">
              {[
                { href: "/deals", label: "Flash deals", icon: Percent },
                { href: "/products?sort=newest", label: "New arrivals", icon: Sparkles },
                { href: "/track", label: "Track my order", icon: Truck },
                { href: "/account/orders", label: "My orders", icon: Package },
                { href: "/wishlist", label: `Wishlist${wishlist.length ? ` (${wishlist.length})` : ""}`, icon: Heart },
                { href: "/cart", label: `Cart${cartCount ? ` (${cartCount})` : ""}`, icon: ShoppingCart },
                { href: "/help", label: "Customer care", icon: Headphones },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium text-ink-700 hover:bg-ink-50"
                >
                  <item.icon className="h-4 w-4 text-ink-400" /> {item.label}
                </Link>
              ))}

              <p className="px-3.5 pb-1 pt-4 text-[11px] font-bold uppercase tracking-wider text-ink-400">
                Shop by category
              </p>
              {categories.map((category) => (
                <Link
                  key={category.slug}
                  href={`/category/${category.slug}`}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13px] text-ink-600 hover:bg-brand-50 hover:text-brand-700"
                >
                  <Store className="h-3.5 w-3.5 text-ink-300" /> {category.name}
                </Link>
              ))}

              {user && ["STAFF", "ADMIN", "SUPER_ADMIN"].includes(user.role) && (
                <Link
                  href="/admin"
                  onClick={() => setOpen(false)}
                  className="mt-2 flex items-center gap-3 rounded-xl bg-ink-900 px-3.5 py-3 text-sm font-semibold text-white"
                >
                  <LayoutDashboard className="h-4 w-4" /> Admin console
                </Link>
              )}
            </div>

            {user && (
              <button
                onClick={logout}
                className="flex items-center gap-2 border-t border-ink-100 px-5 py-4 text-sm font-medium text-rose-600"
              >
                <LogOut className="h-4 w-4" /> Sign out
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export function DeliveryPin() {
  return (
    <div className="hidden items-center gap-1.5 text-[12px] text-ink-500 xl:flex">
      <MapPin className="h-3.5 w-3.5 text-brand-500" />
      <span>
        Deliver to <span className="font-semibold text-ink-800">Kumasi, Ashanti</span>
      </span>
    </div>
  );
}
