import Link from "next/link";
import { ArrowRight, Home, LifeBuoy, PackageSearch } from "lucide-react";

export default function NotFound() {
  return (
    <div className="container-page py-16">
      <div className="mx-auto max-w-lg text-center">
        <p className="font-display text-[76px] font-extrabold leading-none tracking-tight text-ink-100">404</p>
        <h1 className="-mt-4 font-display text-2xl font-extrabold text-ink-900">This page took a different route.</h1>
        <p className="mx-auto mt-2 max-w-sm text-[13px] leading-6 text-ink-500">
          The page you’re looking for has moved or never existed. Try the storefront, or let us help you find what you
          need.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link href="/" className="btn btn-primary btn-md">
            <Home className="h-4 w-4" /> Back to home
          </Link>
          <Link href="/products" className="btn btn-outline btn-md">
            Browse products <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-8 grid gap-2 sm:grid-cols-2">
          {[
            { icon: PackageSearch, title: "Track an order", copy: "See where your parcel is", href: "/track" },
            { icon: LifeBuoy, title: "Help centre", copy: "Answers to common questions", href: "/help" },
          ].map((item) => (
            <Link key={item.title} href={item.href} className="rounded-xl border border-ink-100 bg-white p-4 text-left transition hover:border-brand-200 hover:shadow-card">
              <item.icon className="h-4 w-4 text-brand-500" />
              <p className="mt-2 text-[12.5px] font-bold text-ink-900">{item.title}</p>
              <p className="text-[11px] text-ink-400">{item.copy}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
