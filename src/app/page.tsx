import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  Check,
  Clock,
  Flame,
  Headphones,
  PackageCheck,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  Zap,
} from "lucide-react";
import { ProductCard } from "@/components/shop/product-card";
import { ProductCarousel } from "@/components/shop/product-carousel";
import { SectionHeader } from "@/components/shop/section-header";
import { Countdown } from "@/components/shop/countdown";
import {
  getFeaturedProducts,
  getFlashDeals,
  getNewArrivals,
  getTrendingProducts,
  listCategories,
} from "@/lib/services/catalog";
import { getStoreConfig } from "@/lib/settings";
import { formatMoney } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [categories, flashDeals, trending, featured, newArrivals] = await Promise.all([
    Promise.resolve(listCategories()),
    Promise.resolve(getFlashDeals(8)),
    Promise.resolve(getTrendingProducts(8)),
    Promise.resolve(getFeaturedProducts(4)),
    Promise.resolve(getNewArrivals(8)),
  ]);
  const config = getStoreConfig();
  const soonestFlash = flashDeals
    .map((product) => (product.flash_ends_at ? new Date(product.flash_ends_at).getTime() : Infinity))
    .filter((time) => Number.isFinite(time))
    .sort((a, b) => a - b)[0];
  const flashEndsAt = soonestFlash ? new Date(soonestFlash).toISOString() : null;

  return (
    <div className="bg-white">
      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="container-page pt-4 sm:pt-6">
        <div className="grid gap-3 lg:grid-cols-3">
          <div className="relative overflow-hidden rounded-3xl bg-ink-900 lg:col-span-2">
            <Image
              src="/images/brand/hero-1.jpg"
              alt="Shop the season's best deals at Morgan Deals"
              width={1600}
              height={900}
              priority
              className="h-[320px] w-full object-cover object-[60%_center] sm:h-[400px] lg:h-[440px]"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-ink-950/90 via-ink-950/55 to-transparent" />
            <div className="absolute inset-0 flex flex-col justify-center p-6 sm:p-10 lg:max-w-[62%]">
              <span className="mb-4 inline-flex w-fit items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-white ring-1 ring-inset ring-white/20 backdrop-blur">
                <Sparkles className="h-3 w-3 text-brand-400" /> New season · Up to 40% off
              </span>
              <h1 className="font-display text-[30px] font-extrabold leading-[1.05] tracking-tight text-white text-balance sm:text-[44px] lg:text-[50px]">
                Everything you love,
                <br />
                <span className="text-brand-400">delivered same day.</span>
              </h1>
              <p className="mt-4 max-w-md text-[13.5px] leading-6 text-white/70 sm:text-[15px]">
                Authentic tech, home essentials and everyday style — paid securely with MoMo and delivered
                by Ako riders across all 16 regions.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                <Link href="/products" className="btn btn-primary btn-lg">
                  Shop all deals <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/deals"
                  className="btn btn-lg border border-white/20 bg-white/5 text-white backdrop-blur hover:bg-white/10"
                >
                  <Zap className="h-4 w-4 text-amber-400" /> Flash sale
                </Link>
              </div>
              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-[11.5px] text-white/60">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-mint-400" /> Hubtel-secured payments
                </span>
                <span className="flex items-center gap-1.5">
                  <Truck className="h-3.5 w-3.5 text-brand-400" /> Ako rider delivery
                </span>
                <span className="flex items-center gap-1.5">
                  <RotateCcw className="h-3.5 w-3.5 text-sky-400" /> 7-day returns
                </span>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            <Link
              href="/category/computers-laptops"
              className="group relative overflow-hidden rounded-3xl bg-ink-900"
            >
              <Image
                src="/images/brand/promo-electronics.jpg"
                alt="Electronics deals"
                width={900}
                height={600}
                className="h-[150px] w-full object-cover transition-transform duration-700 group-hover:scale-105 lg:h-[214px]"
              />
              <div className="absolute inset-0 bg-gradient-to-tr from-ink-950/85 via-ink-950/30 to-transparent" />
              <div className="absolute inset-0 flex flex-col justify-between p-4">
                <span className="w-fit rounded-full bg-brand-500 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
                  Save 25%
                </span>
                <div>
                  <p className="font-display text-[15px] font-extrabold leading-tight text-white">
                    Tech that works harder
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-white/60">
                    Laptops &amp; audio <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                  </p>
                </div>
              </div>
            </Link>

            <Link href="/category/fashion" className="group relative overflow-hidden rounded-3xl bg-cream">
              <Image
                src="/images/brand/promo-fashion.jpg"
                alt="Fashion deals"
                width={900}
                height={600}
                className="h-[150px] w-full object-cover transition-transform duration-700 group-hover:scale-105 lg:h-[214px]"
              />
              <div className="absolute inset-0 bg-gradient-to-tr from-ink-950/80 via-ink-950/20 to-transparent" />
              <div className="absolute inset-0 flex flex-col justify-between p-4">
                <span className="w-fit rounded-full bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-ink-900">
                  New arrivals
                </span>
                <div>
                  <p className="font-display text-[15px] font-extrabold leading-tight text-white">
                    Style for every day
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-white/60">
                    Shoes, bags &amp; watches
                    <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                  </p>
                </div>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* ── Value props ──────────────────────────────────────────────────── */}
      <section className="container-page mt-4">
        <div className="grid grid-cols-2 gap-2 rounded-2xl border border-ink-100 bg-white p-2 shadow-card sm:grid-cols-4">
          {[
            { icon: Truck, title: "Free delivery", copy: `On orders over ${formatMoney(config.freeShippingThreshold, { decimals: false })}` },
            { icon: ShieldCheck, title: "100% authentic", copy: "Verified sellers only" },
            { icon: Banknote, title: "Pay your way", copy: "MoMo, card or on delivery" },
            { icon: Headphones, title: "7-day support", copy: "Real humans, fast replies" },
          ].map((item) => (
            <div key={item.title} className="flex items-center gap-2.5 rounded-xl px-2.5 py-2.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50">
                <item.icon className="h-[17px] w-[17px] text-brand-600" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[12.5px] font-bold text-ink-900">{item.title}</p>
                <p className="truncate text-[11px] text-ink-400">{item.copy}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Categories ───────────────────────────────────────────────────── */}
      <section className="container-page mt-10">
        <SectionHeader
          eyebrow="Browse"
          title="Shop by department"
          description="Twelve departments, thousands of authentic products."
          href="/products"
          hrefLabel="All departments"
        />
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 lg:grid-cols-6">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/category/${category.slug}`}
              className="group flex flex-col items-center gap-2.5 rounded-2xl border border-ink-100 bg-white p-3 text-center transition-all hover:-translate-y-1 hover:border-brand-200 hover:shadow-card"
            >
              <span className="relative h-16 w-16 overflow-hidden rounded-xl bg-ink-50">
                <Image
                  src={category.image_url ?? "/images/placeholder.png"}
                  alt={category.name}
                  fill
                  sizes="64px"
                  className="object-cover transition-transform duration-500 group-hover:scale-110"
                />
              </span>
              <span className="text-[11.5px] font-semibold leading-tight text-ink-700 group-hover:text-brand-600">
                {category.name}
              </span>
              <span className="text-[10px] text-ink-400">{category.product_count} items</span>
            </Link>
          ))}
        </div>
      </section>

      {/* ── Flash deals ──────────────────────────────────────────────────── */}
      {flashDeals.length > 0 && (
        <section className="mt-12 bg-ink-950 py-9">
          <div className="container-page">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-500 shadow-glow">
                  <Zap className="h-5 w-5 text-white" />
                </span>
                <div>
                  <h2 className="font-display text-xl font-extrabold text-white sm:text-2xl">Flash deals</h2>
                  <p className="text-[12.5px] text-white/50">Deep discounts — while stock lasts</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="hidden items-center gap-2 sm:flex">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-white/40">Ends in</span>
                  <Countdown endsAt={flashEndsAt} />
                </div>
                <Link href="/deals" className="btn btn-primary btn-md">
                  View all <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {flashDeals.slice(0, 4).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Trending ─────────────────────────────────────────────────────── */}
      <section className="container-page mt-12">
        <SectionHeader
          eyebrow="Most loved"
          title="Trending this week"
          description="What thousands of Ghanaians are buying right now."
          href="/products?sort=best-selling"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {trending.map((product, index) => (
            <ProductCard key={product.id} product={product} priority={index < 4} />
          ))}
        </div>
      </section>

      {/* ── Promo band ───────────────────────────────────────────────────── */}
      <section className="container-page mt-12">
        <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr]">
          <Link
            href="/category/home-appliances"
            className="group relative overflow-hidden rounded-3xl bg-ink-900"
          >
            <Image
              src="/images/brand/promo-appliances.jpg"
              alt="Home appliances"
              width={1600}
              height={700}
              className="h-[230px] w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-ink-950/90 via-ink-950/50 to-transparent" />
            <div className="absolute inset-0 flex flex-col justify-center p-6 sm:p-9">
              <span className="mb-2 w-fit rounded-full bg-mint-500 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
                Kitchen &amp; home
              </span>
              <p className="font-display text-2xl font-extrabold leading-tight text-white sm:text-[28px]">
                Upgrade your home
                <br />
                for less
              </p>
              <p className="mt-2 max-w-xs text-[12.5px] text-white/60">
                Fridges, washers, air fryers and small appliances — with 2-year warranty options.
              </p>
              <span className="mt-4 flex w-fit items-center gap-1.5 text-[12.5px] font-semibold text-brand-400">
                Shop appliances <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </Link>

          <div className="relative overflow-hidden rounded-3xl bg-brand-500 p-6 sm:p-8">
            <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
            <div className="absolute -bottom-14 -left-8 h-44 w-44 rounded-full bg-white/5" />
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/70">
              Morgan Deals membership
            </p>
            <h3 className="mt-2 font-display text-2xl font-extrabold leading-tight text-white">
              Free delivery,
              <br />
              every single order.
            </h3>
            <p className="mt-2 max-w-[260px] text-[12.5px] leading-6 text-white/80">
              Spend {formatMoney(config.freeShippingThreshold, { decimals: false })} or more and delivery is
              on us — anywhere in Ghana.
            </p>
            <ul className="mt-4 space-y-1.5">
              {["Priority Ako dispatch", "Free returns within 7 days", "Members-only flash sales"].map((item) => (
                <li key={item} className="flex items-center gap-2 text-[12px] font-medium text-white">
                  <Check className="h-3.5 w-3.5" /> {item}
                </li>
              ))}
            </ul>
            <Link
              href="/auth/register"
              className="btn btn-md mt-5 bg-white text-ink-900 hover:bg-white/90"
            >
              Create free account
            </Link>
          </div>
        </div>
      </section>

      {/* ── Editors picks ────────────────────────────────────────────────── */}
      {featured.length > 0 && (
        <section className="container-page mt-12">
          <SectionHeader
            eyebrow="Handpicked"
            title="Morgan's picks"
            description="Tested, verified and loved by our team."
            href="/products?sort=rating"
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* ── New arrivals ─────────────────────────────────────────────────── */}
      <section className="container-page mt-12">
        <SectionHeader
          eyebrow="Just landed"
          title="New arrivals"
          description="Fresh stock added this week."
          href="/products?sort=newest"
        />
        <ProductCarousel products={newArrivals} />
      </section>

      {/* ── Delivery promise ─────────────────────────────────────────────── */}
      <section className="container-page mt-14">
        <div className="overflow-hidden rounded-3xl border border-ink-100 bg-ink-50/60">
          <div className="grid items-center gap-6 lg:grid-cols-2">
            <div className="order-2 p-7 sm:p-10 lg:order-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-brand-600 shadow-sm">
                <Truck className="h-3 w-3" /> Powered by Ako
              </span>
              <h2 className="mt-4 font-display text-2xl font-extrabold leading-tight text-ink-900 sm:text-[30px]">
                From our warehouse to your door,
                <br className="hidden sm:block" /> tracked in real time.
              </h2>
              <p className="mt-3 max-w-lg text-[13.5px] leading-6 text-ink-600">
                Every Morgan Deals order is handed to a vetted Ako rider. You get live status updates from
                pickup to delivery, the rider’s name and phone number, and proof of delivery — no guesswork.
              </p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {[
                  { icon: PackageCheck, title: "Careful packing", copy: "Double-checked before pickup" },
                  { icon: Clock, title: "Same-day dispatch", copy: "Order before 2pm" },
                  { icon: Star, title: "Rated riders", copy: "4.8★ average rating" },
                  { icon: BadgeCheck, title: "Proof of delivery", copy: "Signed on arrival" },
                ].map((item) => (
                  <div key={item.title} className="flex items-start gap-2.5 rounded-xl bg-white p-3 shadow-sm">
                    <item.icon className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                    <div>
                      <p className="text-[12.5px] font-bold text-ink-900">{item.title}</p>
                      <p className="text-[11.5px] text-ink-400">{item.copy}</p>
                    </div>
                  </div>
                ))}
              </div>
              <Link href="/track" className="btn btn-dark btn-md mt-6">
                Track an order <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="relative order-1 h-[260px] lg:order-2 lg:h-full lg:min-h-[420px]">
              <Image
                src="/images/brand/ako-rider.jpg"
                alt="Ako delivery rider with a Morgan Deals parcel"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
              <div className="absolute bottom-4 left-4 rounded-2xl bg-white/95 px-4 py-3 shadow-lift backdrop-blur">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-mint-500">
                    <Check className="h-4 w-4 text-white" />
                  </span>
                  <div>
                    <p className="text-[12px] font-bold text-ink-900">Order delivered</p>
                    <p className="text-[10.5px] text-ink-400">Kumasi · 38 minutes</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Brand strip ──────────────────────────────────────────────────── */}
      <section className="container-page mt-12">
        <div className="rounded-2xl border border-ink-100 bg-white p-5">
          <p className="mb-4 text-center text-[11px] font-bold uppercase tracking-[0.2em] text-ink-400">
            Trusted brands on Morgan Deals
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
            {["Apple", "Samsung", "Sony", "HP", "LG", "Nike", "Adidas", "Nestlé", "CeraVe", "JBL"].map((brand) => (
              <span key={brand} className="font-display text-[15px] font-bold tracking-tight text-ink-300">
                {brand}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ── Deals CTA ────────────────────────────────────────────────────── */}
      <section className="container-page mt-12">
        <div className="relative overflow-hidden rounded-3xl bg-ink-900 px-6 py-10 text-center sm:px-12">
          <div className="absolute inset-0 bg-grid opacity-40" />
          <div className="relative">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/80 ring-1 ring-inset ring-white/15">
              <Flame className="h-3 w-3 text-brand-400" /> Limited time
            </span>
            <h2 className="mx-auto mt-4 max-w-2xl font-display text-2xl font-extrabold leading-tight text-white sm:text-[34px]">
              Up to 40% off across every department
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-[13.5px] text-white/60">
              Use code <span className="rounded bg-white/10 px-1.5 py-0.5 font-bold text-white">MORGAN10</span> at
              checkout for an extra 10% off your first order.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <Link href="/products" className="btn btn-primary btn-lg">
                Start shopping
              </Link>
              <Link href="/deals" className="btn btn-lg border border-white/20 text-white hover:bg-white/10">
                See flash deals
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
