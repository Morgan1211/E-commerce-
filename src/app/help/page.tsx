import type { Metadata } from "next";
import Link from "next/link";
import { CreditCard, LifeBuoy, MessageSquare, Package, Phone, RotateCcw, Truck } from "lucide-react";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { HelpSearch, type HelpArticle } from "@/components/info/help-search";
import { getStoreConfig } from "@/lib/settings";

export const metadata: Metadata = { title: "Help centre" };

const TOPICS = [
  { icon: Truck, title: "Delivery & shipping", copy: "Timelines, fees and Ako rider tracking", href: "#delivery" },
  { icon: RotateCcw, title: "Returns & refunds", copy: "7-day returns, how to start one", href: "#returns" },
  { icon: CreditCard, title: "Payment options", copy: "MoMo, cards, cash on delivery", href: "#payments" },
  { icon: Package, title: "Orders", copy: "Placing, changing, cancelling", href: "#orders" },
];

const ARTICLES: HelpArticle[] = [
  { section: "Delivery", question: "How long does delivery take?", answer: "Kumasi orders arrive same-day when placed before 3pm. Accra, Takoradi and other regional capitals take 1–2 business days. Every order is dispatched through our Ako rider network, so you get live tracking from pickup to doorstep.", href: "/track" },
  { section: "Delivery", question: "How much does delivery cost?", answer: "Standard delivery is GH₵25 and express is GH₵45. Orders of GH₵500 or more ship free. Store pickup at Adum, Kumasi is free." },
  { section: "Delivery", question: "Can I track my rider?", answer: "Yes. Enter your order reference on the tracking page and you will see the rider's name, phone number and live status updates as the parcel moves.", href: "/track" },
  { section: "Returns", question: "What is your return policy?", answer: "Unused items in original packaging can be returned within 7 days of delivery. Perishables, opened cosmetics and personalised items are excluded. Faulty electronics are covered for 14 days.", href: "/legal/returns" },
  { section: "Returns", question: "How do I start a return?", answer: "Open your account, find the order and tap Request return — or message support with your reference. We arrange rider pickup at no cost when the item is faulty." },
  { section: "Returns", question: "When will my refund arrive?", answer: "Refunds are processed within 24 hours of inspection. Mobile money arrives instantly, card refunds take 3–5 business days depending on your bank, and cash-on-delivery refunds are paid via MoMo." },
  { section: "Payments", question: "Which payment methods can I use?", answer: "MTN MoMo, Telecel Cash, AT Money, Visa/Mastercard and cash on delivery. All digital payments are processed by Hubtel, a Bank of Ghana licensed PSP.", href: "/legal/terms" },
  { section: "Payments", question: "Is it safe to pay online?", answer: "Yes. Card and mobile money details are entered on Hubtel's PCI-DSS compliant page — Morgan Deals never sees or stores your PIN or full card number." },
  { section: "Payments", question: "My payment failed but I was debited.", answer: "Failed authorisations are reversed automatically within 24 hours. If the money has not returned after 48 hours, message us with the reference and we will chase Hubtel on your behalf.", href: "/contact" },
  { section: "Orders", question: "Can I change my order after checkout?", answer: "You can change the delivery address or add items until the order is marked Packed. After dispatch, changes are handled by the rider." },
  { section: "Orders", question: "How do I use a coupon code?", answer: "Enter the code in the Promo box in your cart. It is applied instantly. Codes can be stack-free, expiry-limited and sometimes have a minimum spend. Try MORGAN10 for 10% off your first order." },
  { section: "Orders", question: "Do you deliver outside Ghana?", answer: "Not yet. Morgan Deals currently delivers to all 16 regions of Ghana, with pickup hubs in Kumasi and Accra." },
];

export default function HelpPage() {
  const config = getStoreConfig();

  return (
    <div className="container-page py-6">
      <Breadcrumbs items={[{ label: "Help centre" }]} />

      <section className="relative mt-4 overflow-hidden rounded-3xl bg-ink-950 px-6 py-12 text-center sm:px-10">
        <div className="bg-grid absolute inset-0 opacity-40" />
        <div className="absolute inset-0 bg-radial-brand" />
        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white/80">
            <LifeBuoy className="h-3 w-3" /> Help centre
          </span>
          <h1 className="mt-3 font-display text-2xl font-extrabold text-white sm:text-[34px]">How can we help?</h1>
          <p className="mx-auto mt-2 max-w-lg text-[13.5px] text-white/60">
            Answers to the questions we hear most. Still stuck? Our Kumasi team is a message away.
          </p>
          <div className="mt-6">
            <HelpSearch articles={ARTICLES} />
          </div>
        </div>
      </section>

      <section className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {TOPICS.map((topic) => (
          <a key={topic.title} href={topic.href} className="group rounded-2xl border border-ink-100 bg-white p-4 transition hover:border-brand-200 hover:shadow-card">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-600 transition group-hover:bg-brand-500 group-hover:text-white">
              <topic.icon className="h-4 w-4" />
            </span>
            <p className="mt-3 text-[12.5px] font-bold text-ink-900">{topic.title}</p>
            <p className="mt-0.5 text-[11.5px] leading-4 text-ink-400">{topic.copy}</p>
          </a>
        ))}
      </section>

      <section id="delivery" className="mt-8 grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          {[
            {
              id: "delivery",
              title: "Delivery & shipping",
              body: [
                ["Same-day (Kumasi)", "Order before 3:00pm · delivered today · GH₵25"],
                ["Express (nationwide)", "1 business day to regional capitals · GH₵45"],
                ["Standard (nationwide)", "2–3 business days · GH₵25"],
                ["Store pickup", "Adum, Kejetia Road, Kumasi · Free · ready in 2 hours"],
              ],
            },
          ].map((block) => (
            <div key={block.id} className="rounded-2xl border border-ink-100 bg-white p-5">
              <h2 className="font-display text-[16px] font-extrabold text-ink-900">{block.title}</h2>
              <ul className="mt-3 divide-y divide-ink-100">
                {block.body.map(([label, value]) => (
                  <li key={label} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[12.5px]">
                    <span className="font-semibold text-ink-800">{label}</span>
                    <span className="text-ink-500">{value}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 rounded-lg bg-mint-50/70 px-3 py-2 text-[11.5px] text-mint-800">
                Free delivery on every order of GH₵{config.freeShippingThreshold} or more.
              </p>
            </div>
          ))}

          <div id="payments" className="rounded-2xl border border-ink-100 bg-white p-5">
            <h2 className="font-display text-[16px] font-extrabold text-ink-900">Payment options</h2>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {[
                ["Mobile money", "MTN · Telecel · AT"],
                ["Cards", "Visa · Mastercard"],
                ["Cash on delivery", "Pay the rider"],
              ].map(([title, copy]) => (
                <div key={title} className="rounded-xl bg-ink-50/70 p-3">
                  <p className="text-[12px] font-bold text-ink-900">{title}</p>
                  <p className="text-[11px] text-ink-500">{copy}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[11.5px] leading-5 text-ink-500">
              Payments are collected by Hubtel. We never store your card number or mobile money PIN.
            </p>
          </div>
        </div>

        <aside className="space-y-3">
          <div className="rounded-2xl border border-ink-100 bg-white p-5">
            <h3 className="font-display text-[13.5px] font-bold text-ink-900">Talk to a human</h3>
            <div className="mt-3 space-y-2.5 text-[12px]">
              <a href={`tel:${config.supportPhone.replace(/\s/g, "")}`} className="flex items-center gap-2 text-ink-600 hover:text-brand-600">
                <Phone className="h-3.5 w-3.5 text-ink-300" /> {config.supportPhone}
              </a>
              <a href={`https://wa.me/${config.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-ink-600 hover:text-brand-600">
                <MessageSquare className="h-3.5 w-3.5 text-ink-300" /> WhatsApp
              </a>
              <p className="text-[11px] text-ink-400">{config.storeHours}</p>
            </div>
            <Link href="/contact" className="btn btn-primary btn-sm mt-3 w-full">
              Send a message
            </Link>
          </div>

          <div id="returns" className="rounded-2xl border border-ink-100 bg-white p-5">
            <h3 className="font-display text-[13.5px] font-bold text-ink-900">Returns in 3 steps</h3>
            <ol className="mt-3 space-y-2 text-[11.5px] leading-5 text-ink-600">
              <li><b className="text-ink-900">1.</b> Request the return from your account.</li>
              <li><b className="text-ink-900">2.</b> An Ako rider collects the item.</li>
              <li><b className="text-ink-900">3.</b> Refund or replacement within 24h.</li>
            </ol>
            <Link href="/legal/returns" className="mt-3 inline-block text-[11.5px] font-semibold text-brand-600 hover:underline">
              Read the full policy →
            </Link>
          </div>
        </aside>
      </section>
    </div>
  );
}
