import type { Metadata } from "next";
import { TrackForm } from "@/components/order/track-form";
import { Truck, MapPin, Clock, ShieldCheck } from "lucide-react";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";

export const metadata: Metadata = { title: "Track your order" };

export default function TrackPage() {
  return (
    <div className="container-page py-6">
      <Breadcrumbs items={[{ label: "Track order" }]} />
      <div className="mx-auto mt-6 max-w-4xl">
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-brand-700">
            <Truck className="h-3 w-3" /> Ako live tracking
          </span>
          <h1 className="mt-3 font-display text-2xl font-extrabold text-ink-900 sm:text-[32px]">
            Where is my order?
          </h1>
          <p className="mx-auto mt-2 max-w-lg text-[13.5px] text-ink-500">
            Enter your order reference to see live rider updates, estimated arrival and delivery history.
          </p>
        </div>

        <div className="mx-auto mt-6 max-w-md rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
          <TrackForm />
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          {[
            { icon: MapPin, title: "Real rider location", copy: "See exactly where your parcel is" },
            { icon: Clock, title: "Accurate ETAs", copy: "Updated with every scan" },
            { icon: ShieldCheck, title: "Proof of delivery", copy: "Signed for on arrival" },
          ].map((item) => (
            <div key={item.title} className="rounded-xl border border-ink-100 bg-white p-4">
              <item.icon className="h-4 w-4 text-brand-500" />
              <p className="mt-2 text-[12.5px] font-bold text-ink-900">{item.title}</p>
              <p className="text-[11.5px] text-ink-400">{item.copy}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
