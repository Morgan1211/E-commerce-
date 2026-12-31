import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Award, HeartHandshake, MapPin, ShieldCheck, Sparkles, Store, Truck, Users } from "lucide-react";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { getStoreConfig } from "@/lib/settings";

export const metadata: Metadata = { title: "About Morgan Deals" };

const STATS = [
  { value: "120k+", label: "Orders delivered" },
  { value: "16", label: "Regions served" },
  { value: "4.8/5", label: "Customer rating" },
  { value: "48h", label: "Avg. dispatch time" },
];

const VALUES = [
  { icon: ShieldCheck, title: "Genuine stock only", copy: "Every product is sourced from authorised distributors and sealed in original packaging." },
  { icon: Truck, title: "Riders, not waiting", copy: "Our Ako dispatch network moves parcels same-day across Kumasi and Accra." },
  { icon: HeartHandshake, title: "Real humans on support", copy: "Call, WhatsApp or message us — a person in Kumasi answers, not a bot." },
  { icon: Award, title: "Fair, transparent pricing", copy: "No hidden fees. Delivery cost is shown before you pay, always." },
];

const TIMELINE = [
  { year: "2019", title: "A market stall in Adum", copy: "Morgan Deals began selling phone accessories from a single table in Kumasi's Adum market." },
  { year: "2021", title: "First warehouse", copy: "We moved into a 400m² warehouse and added appliances and groceries to the catalogue." },
  { year: "2023", title: "Ako delivery partnership", copy: "Partnering with Ako let us promise same-day delivery with live rider tracking." },
  { year: "2025", title: "Nationwide", copy: "Morgan Deals now ships to all 16 regions with Hubtel-powered payments and 24/7 support." },
];

export default function AboutPage() {
  const config = getStoreConfig();

  return (
    <div className="pb-10">
      <div className="container-page pt-6">
        <Breadcrumbs items={[{ label: "About us" }]} />
      </div>

      <section className="container-page mt-4">
        <div className="relative overflow-hidden rounded-3xl bg-ink-950">
          <Image src="/images/brand/hero-1.jpg" alt="Morgan Deals warehouse" fill sizes="100vw" className="object-cover opacity-45" priority />
          <div className="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/80 to-transparent" />
          <div className="relative px-6 py-14 sm:px-12 sm:py-20">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-500/15 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-brand-300">
              <Sparkles className="h-3 w-3" /> Our story
            </span>
            <h1 className="mt-3 max-w-xl font-display text-3xl font-extrabold leading-tight text-white sm:text-[42px]">
              Built in Kumasi, for the way Ghana shops.
            </h1>
            <p className="mt-3 max-w-lg text-[14px] leading-6 text-white/65">
              {config.storeName} started with one table in Adum market. Today we deliver genuine electronics,
              appliances and everyday essentials to homes and businesses across all 16 regions — with prices you can
              trust and riders you can track.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link href="/products" className="btn btn-primary btn-lg">
                Shop the catalogue <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/contact" className="btn btn-outline btn-lg border-white/25 bg-white/5 text-white hover:bg-white/10">
                Talk to us
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {STATS.map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-ink-100 bg-white p-5 text-center">
            <p className="font-display text-2xl font-extrabold text-ink-900">{stat.value}</p>
            <p className="mt-0.5 text-[11px] font-medium uppercase tracking-wide text-ink-400">{stat.label}</p>
          </div>
        ))}
      </section>

      <section className="container-page mt-10">
        <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr] lg:items-center">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-600">What we stand for</p>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-ink-900 sm:text-[30px]">
              Commerce that respects your time and money.
            </h2>
            <p className="mt-3 text-[13.5px] leading-6 text-ink-500">
              Shopping online in Ghana used to mean uncertain stock, blurry photos and delivery you had to chase. We
              built {config.storeName} as the opposite: accurate inventory, real photography, upfront delivery pricing
              and riders you can see on a map.
            </p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {VALUES.map((value) => (
                <div key={value.title} className="rounded-xl border border-ink-100 bg-white p-3.5">
                  <value.icon className="h-4 w-4 text-brand-500" />
                  <p className="mt-2 text-[12px] font-bold text-ink-900">{value.title}</p>
                  <p className="mt-0.5 text-[11px] leading-4 text-ink-400">{value.copy}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl">
            <Image src="/images/brand/promo-electronics.jpg" alt="Morgan Deals store" fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
          </div>
        </div>
      </section>

      <section className="container-page mt-12">
        <div className="rounded-3xl bg-ink-50/80 p-6 sm:p-10">
          <h2 className="font-display text-xl font-extrabold text-ink-900">How we got here</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TIMELINE.map((entry) => (
              <div key={entry.year} className="relative rounded-2xl border border-ink-100 bg-white p-4">
                <span className="font-display text-[13px] font-extrabold text-brand-600">{entry.year}</span>
                <p className="mt-1 text-[12.5px] font-bold text-ink-900">{entry.title}</p>
                <p className="mt-1 text-[11px] leading-4 text-ink-500">{entry.copy}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page mt-8">
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { icon: Store, label: "Kumasi flagship", value: config.address },
            { icon: MapPin, label: "Accra hub", value: "Osu, Oxford Street" },
            { icon: Users, label: "Support hours", value: config.storeHours },
          ].map((item) => (
            <div key={item.label} className="flex items-start gap-3 rounded-2xl border border-ink-100 bg-white p-4">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-ink-900 text-white">
                <item.icon className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-ink-400">{item.label}</p>
                <p className="text-[12.5px] font-medium text-ink-800">{item.value}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
