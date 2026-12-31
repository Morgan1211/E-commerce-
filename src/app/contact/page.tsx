import type { Metadata } from "next";
import { Clock, Mail, MapPin, MessageSquare, Phone } from "lucide-react";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { ContactForm } from "@/components/info/contact-form";
import { getStoreConfig } from "@/lib/settings";

export const metadata: Metadata = { title: "Contact us" };

export default function ContactPage() {
  const config = getStoreConfig();
  const phone = config.supportPhone.replace(/\s/g, "");

  return (
    <div className="container-page py-6">
      <Breadcrumbs items={[{ label: "Contact us" }]} />

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.15fr_1fr]">
        <div className="rounded-3xl border border-ink-100 bg-white p-6 sm:p-8">
          <h1 className="font-display text-2xl font-extrabold text-ink-900 sm:text-[30px]">Let’s talk.</h1>
          <p className="mt-2 max-w-md text-[13px] leading-6 text-ink-500">
            Questions about an order, a bulk quote, or partnering with us? Send a message and a real person from our
            Kumasi team will reply within one business day.
          </p>
          <div className="mt-6">
            <ContactForm />
          </div>
        </div>

        <div className="space-y-3">
          <div className="rounded-2xl bg-ink-950 p-6 text-white">
            <h2 className="font-display text-[15px] font-bold">Prefer to call?</h2>
            <p className="mt-1 text-[12px] text-white/55">Lines are open during store hours.</p>
            <a href={`tel:${phone}`} className="mt-4 flex items-center gap-3 rounded-xl bg-white/10 px-3.5 py-3 transition hover:bg-white/15">
              <Phone className="h-4 w-4 text-brand-400" />
              <span className="text-[13.5px] font-semibold">{config.supportPhone}</span>
            </a>
            <a
              href={`https://wa.me/${config.whatsapp.replace(/\D/g, "")}`}
              target="_blank"
              rel="noreferrer"
              className="mt-2 flex items-center gap-3 rounded-xl bg-white/10 px-3.5 py-3 transition hover:bg-white/15"
            >
              <MessageSquare className="h-4 w-4 text-mint-400" />
              <span className="text-[13.5px] font-semibold">WhatsApp us</span>
            </a>
            <a href={`mailto:${config.supportEmail}`} className="mt-2 flex items-center gap-3 rounded-xl bg-white/10 px-3.5 py-3 transition hover:bg-white/15">
              <Mail className="h-4 w-4 text-sky-400" />
              <span className="text-[13.5px] font-semibold">{config.supportEmail}</span>
            </a>
          </div>

          <div className="rounded-2xl border border-ink-100 bg-white p-5">
            <h3 className="font-display text-[13.5px] font-bold text-ink-900">Visit the store</h3>
            <p className="mt-2 flex items-start gap-2 text-[12.5px] leading-5 text-ink-600">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-300" /> {config.address}
            </p>
            <p className="mt-1.5 flex items-start gap-2 text-[12.5px] text-ink-600">
              <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-300" /> {config.storeHours}
            </p>
            <div className="mt-3 overflow-hidden rounded-xl border border-ink-100">
              <iframe
                title="Morgan Deals store location"
                src="https://www.openstreetmap.org/export/embed.html?bbox=-1.6330%2C6.6835%2C-1.6040%2C6.7035&layer=mapnik&marker=6.6935%2C-1.6185"
                className="h-44 w-full"
                loading="lazy"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {[
              ["Order support", "Mon–Sat, 8am–8pm"],
              ["Bulk & corporate", "sales@morgandeals.com"],
            ].map(([title, copy]) => (
              <div key={title} className="rounded-xl border border-ink-100 bg-white p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wide text-ink-400">{title}</p>
                <p className="mt-0.5 text-[11.5px] font-medium text-ink-800">{copy}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
