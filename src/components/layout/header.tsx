import Link from "next/link";
import {
  BadgePercent,
  ChevronRight,
  Headphones,
  Megaphone,
  ShieldCheck,
  Truck,
  Zap,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { listCategories } from "@/lib/services/catalog";
import { getStoreConfig } from "@/lib/settings";
import { Logo } from "./logo";
import { SearchBar } from "./search-bar";
import { AccountMenu, CartButton, CategoryMenu, DeliveryPin, MobileMenu } from "./header-client";

export async function SiteHeader() {
  const [user, categories, config] = await Promise.all([
    getCurrentUser(),
    Promise.resolve(listCategories()),
    Promise.resolve(getStoreConfig()),
  ]);

  const headerUser = user
    ? { firstName: user.first_name, lastName: user.last_name, email: user.email, role: user.role }
    : null;
  const navCategories = categories.map((category) => ({ name: category.name, slug: category.slug }));

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xl">
      {/* Utility bar */}
      <div className="bg-ink-950 text-white">
        <div className="container-page flex h-9 items-center justify-between gap-4 text-[11px] sm:text-[12px]">
          <div className="flex min-w-0 items-center gap-2">
            <Megaphone className="hidden h-3.5 w-3.5 shrink-0 text-brand-400 sm:block" />
            <div className="relative min-w-0 overflow-hidden">
              <p className="truncate text-white/80">{config.announcement}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-4">
            <Link href="/track" className="hidden items-center gap-1.5 text-white/80 transition-colors hover:text-white sm:flex">
              <Truck className="h-3.5 w-3.5" /> Track order
            </Link>
            <Link href="/help" className="hidden items-center gap-1.5 text-white/80 transition-colors hover:text-white md:flex">
              <Headphones className="h-3.5 w-3.5" /> Help
            </Link>
            <Link
              href="/admin"
              className="flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 font-medium text-white/90 transition-colors hover:bg-white/20"
            >
              <ShieldCheck className="h-3 w-3" /> Admin
            </Link>
          </div>
        </div>
      </div>

      {/* Main bar */}
      <div className="border-b border-ink-100">
        <div className="container-page flex h-16 items-center gap-3 sm:gap-5">
          <MobileMenu categories={navCategories} user={headerUser} />
          <Logo className="shrink-0" />
          <DeliveryPin />
          <div className="hidden flex-1 md:block">
            <SearchBar />
          </div>
          <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
            <Link
              href="/wishlist"
              className="hidden h-10 w-10 place-items-center rounded-xl text-ink-700 transition-colors hover:bg-ink-50 sm:grid"
              aria-label="Wishlist"
            >
              <svg viewBox="0 0 24 24" className="h-[21px] w-[21px]" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
            <AccountMenu user={headerUser} />
            <CartButton />
          </div>
        </div>

        <div className="container-page pb-3 md:hidden">
          <SearchBar />
        </div>
      </div>

      {/* Navigation */}
      <div className="border-b border-ink-100 bg-white">
        <div className="container-page flex h-11 items-center gap-1">
          <CategoryMenu categories={navCategories} />
          <nav className="no-scrollbar flex flex-1 items-center gap-0.5 overflow-x-auto">
            {navCategories.slice(0, 7).map((category) => (
              <Link
                key={category.slug}
                href={`/category/${category.slug}`}
                className="whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-medium text-ink-600 transition-colors hover:bg-ink-50 hover:text-ink-900"
              >
                {category.name}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2 border-l border-ink-100 pl-3">
            <Link
              href="/deals"
              className="flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-brand-50 px-3 py-1.5 text-[13px] font-bold text-brand-700 transition-colors hover:bg-brand-100"
            >
              <Zap className="h-3.5 w-3.5" /> Flash deals
            </Link>
            <Link
              href="/products?sort=discount"
              className="hidden items-center gap-1.5 whitespace-nowrap text-[13px] font-medium text-ink-600 transition-colors hover:text-ink-900 lg:flex"
            >
              <BadgePercent className="h-3.5 w-3.5 text-mint-500" /> Clearance
              <ChevronRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
