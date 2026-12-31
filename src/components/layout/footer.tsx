import Link from "next/link";
import { Clock, Mail, MapPin, Phone, ShieldCheck, Truck } from "lucide-react";
import { getStoreConfig } from "@/lib/settings";
import { Logo } from "./logo";
import { NewsletterForm } from "./newsletter-form";

const COLUMNS = [
  {
    title: "Shop",
    links: [
      { label: "All products", href: "/products" },
      { label: "Flash deals", href: "/deals" },
      { label: "New arrivals", href: "/products?sort=newest" },
      { label: "Clearance", href: "/products?sort=discount" },
      { label: "Wishlist", href: "/wishlist" },
    ],
  },
  {
    title: "Customer care",
    links: [
      { label: "Help centre", href: "/help" },
      { label: "Track your order", href: "/track" },
      { label: "Delivery & shipping", href: "/help#delivery" },
      { label: "Returns & refunds", href: "/help#returns" },
      { label: "Payment options", href: "/help#payments" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About Morgan Deals", href: "/about" },
      { label: "Contact us", href: "/contact" },
      { label: "Privacy policy", href: "/legal/privacy" },
      { label: "Terms of service", href: "/legal/terms" },
      { label: "Admin sign in", href: "/admin" },
    ],
  },
];

export function SiteFooter() {
  const config = getStoreConfig();

  return (
    <footer className="mt-20 bg-ink-950 text-white">
      {/* Trust strip */}
      <div className="border-b border-white/10">
        <div className="container-page grid gap-6 py-8 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Truck, title: "Nationwide delivery", copy: "Ako riders in 48 hours" },
            { icon: ShieldCheck, title: "100% secure payments", copy: "Hubtel encrypted checkout" },
            { icon: Clock, title: "Same-day dispatch", copy: "Order before 2pm" },
            { icon: Phone, title: "Real human support", copy: "7 days a week" },
          ].map((item) => (
            <div key={item.title} className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/5 ring-1 ring-inset ring-white/10">
                <item.icon className="h-[18px] w-[18px] text-brand-400" />
              </span>
              <div>
                <p className="text-[13px] font-semibold text-white">{item.title}</p>
                <p className="text-[12px] text-white/50">{item.copy}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="container-page grid gap-10 py-14 lg:grid-cols-[1.4fr_repeat(3,1fr)_1.6fr]">
        <div>
          <Logo variant="light" />
          <p className="mt-4 max-w-xs text-[13px] leading-6 text-white/60">
            Morgan Deals is a modern Ghanaian marketplace bringing authentic products, fair prices and
            dependable delivery to every region.
          </p>
          <ul className="mt-5 space-y-2.5 text-[13px] text-white/60">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-400" /> {config.address}
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-brand-400" />
              <a href={`tel:${config.supportPhone.replace(/\s/g, "")}`} className="hover:text-white">
                {config.supportPhone}
              </a>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-brand-400" />
              <a href={`mailto:${config.supportEmail}`} className="hover:text-white">
                {config.supportEmail}
              </a>
            </li>
          </ul>
        </div>

        {COLUMNS.map((column) => (
          <div key={column.title}>
            <p className="mb-4 text-[11px] font-bold uppercase tracking-[0.16em] text-white/40">{column.title}</p>
            <ul className="space-y-2.5">
              {column.links.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="text-[13px] text-white/65 transition-colors hover:text-white">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div>
          <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.16em] text-white/40">
            Get deals in your inbox
          </p>
          <p className="mb-4 text-[13px] leading-6 text-white/60">
            Join 12,000+ shoppers. Weekly flash sales, no spam — unsubscribe anytime.
          </p>
          <NewsletterForm />
          <div className="mt-6">
            <p className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.16em] text-white/40">
              We accept
            </p>
            <div className="flex flex-wrap gap-2">
              {["MTN MoMo", "Telecel Cash", "AT Money", "Visa", "Mastercard", "Cash on delivery"].map((label) => (
                <span
                  key={label}
                  className="rounded-md bg-white/5 px-2.5 py-1.5 text-[10px] font-semibold text-white/60 ring-1 ring-inset ring-white/10"
                >
                  {label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-page flex flex-col items-center justify-between gap-3 py-6 text-[12px] text-white/40 sm:flex-row">
          <p>© {new Date().getFullYear()} Morgan Deals Ltd. All rights reserved. Registered in Ghana.</p>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-mint-400" /> Payments by Hubtel
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-400" /> Delivery by Ako
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
