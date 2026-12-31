import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Flame, Percent, Timer, Zap } from "lucide-react";
import { ProductCard } from "@/components/shop/product-card";
import { Countdown } from "@/components/shop/countdown";
import { ProductCarousel } from "@/components/shop/product-carousel";
import { SectionHeader } from "@/components/shop/section-header";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { getFlashDeals, listProducts } from "@/lib/services/catalog";

export const metadata: Metadata = {
  title: "Flash deals & clearance",
  description: "Limited-time discounts on authentic products across Ghana.",
};
export const dynamic = "force-dynamic";

export default function DealsPage() {
  const flash = getFlashDeals(12);
  const biggestDiscounts = listProducts({ sort: "discount", perPage: 8 }).products;
  const soonest = flash
    .map((product) => (product.flash_ends_at ? new Date(product.flash_ends_at).getTime() : Infinity))
    .filter(Number.isFinite)
    .sort((a, b) => a - b)[0];

  return (
    <div>
      <div className="container-page pt-5">
        <Breadcrumbs items={[{ label: "Flash deals" }]} />
      </div>

      <section className="container-page mt-4">
        <div className="relative overflow-hidden rounded-3xl bg-ink-950">
          <Image
            src="/images/brand/hero-1.jpg"
            alt=""
            width={1600}
            height={700}
            className="absolute inset-0 h-full w-full object-cover object-right opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/85 to-ink-950/30" />
          <div className="relative px-6 py-10 sm:px-10 sm:py-14">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-500 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white">
              <Flame className="h-3 w-3" /> Live now
            </span>
            <h1 className="mt-4 max-w-xl font-display text-3xl font-extrabold leading-tight text-white sm:text-[42px]">
              Flash deals ending soon
            </h1>
            <p className="mt-3 max-w-md text-[13.5px] leading-6 text-white/60">
              Genuine discounts, limited stock. Deals refresh every 48 hours — grab yours before the timer runs out.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 ring-1 ring-inset ring-white/15">
                <Timer className="h-4 w-4 text-brand-400" />
                <span className="text-[11px] font-semibold uppercase tracking-wide text-white/60">Ends in</span>
                <Countdown endsAt={soonest ? new Date(soonest).toISOString() : null} />
              </div>
              <Link href="/products?sort=discount" className="btn btn-primary btn-md">
                All discounts <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page mt-10">
        <SectionHeader
          eyebrow="Hot right now"
          title="Flash sale"
          description="Deepest discounts on the platform, refreshed regularly."
          action={
            <span className="flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-[11.5px] font-bold text-brand-700">
              <Zap className="h-3 w-3" /> {flash.length} live deals
            </span>
          }
        />
        {flash.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-ink-200 p-10 text-center text-[13px] text-ink-400">
            No flash deals running right now — check back shortly.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {flash.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      <section className="container-page mt-12">
        <SectionHeader
          eyebrow="Everyday low prices"
          title="Biggest discounts"
          description="Our best price cuts across all departments."
          href="/products?sort=discount"
        />
        <ProductCarousel products={biggestDiscounts} />
      </section>

      <section className="container-page mt-12">
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { icon: Percent, title: "Up to 40% off", copy: "Across tech, home and fashion" },
            { icon: Timer, title: "New deals every 48h", copy: "Set a reminder, they go fast" },
            { icon: Flame, title: "Member early access", copy: "Sign in to see deals first" },
          ].map((item) => (
            <div key={item.title} className="rounded-2xl border border-ink-100 bg-white p-5">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50">
                <item.icon className="h-4 w-4 text-brand-600" />
              </span>
              <p className="mt-3 font-display text-[15px] font-bold text-ink-900">{item.title}</p>
              <p className="text-[12px] text-ink-500">{item.copy}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
