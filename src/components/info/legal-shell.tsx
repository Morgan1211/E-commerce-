import Link from "next/link";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";

const LINKS = [
  { label: "Terms of service", href: "/legal/terms" },
  { label: "Privacy policy", href: "/legal/privacy" },
  { label: "Returns & refunds", href: "/legal/returns" },
  { label: "Help centre", href: "/help" },
];

export function LegalShell({
  title,
  updated,
  intro,
  sections,
  current,
}: {
  title: string;
  updated: string;
  intro: string;
  sections: Array<{ heading: string; body: string[] }>;
  current: string;
}) {
  return (
    <div className="container-page py-6">
      <Breadcrumbs items={[{ label: "Legal" }, { label: title }]} />

      <div className="mt-4 grid gap-6 lg:grid-cols-[240px_1fr]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-ink-400">Legal</p>
          <nav className="mt-2 space-y-1">
            {LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`block rounded-lg px-3 py-2 text-[12.5px] transition ${
                  link.href === current
                    ? "bg-ink-900 font-semibold text-white"
                    : "text-ink-600 hover:bg-ink-50"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </aside>

        <article className="max-w-2xl">
          <h1 className="font-display text-2xl font-extrabold text-ink-900 sm:text-[32px]">{title}</h1>
          <p className="mt-1 text-[11.5px] uppercase tracking-wide text-ink-400">Last updated {updated}</p>
          <p className="mt-4 text-[13.5px] leading-7 text-ink-600">{intro}</p>

          <div className="mt-6 space-y-7">
            {sections.map((section, index) => (
              <section key={section.heading}>
                <h2 className="font-display text-[15px] font-extrabold text-ink-900">
                  {index + 1}. {section.heading}
                </h2>
                {section.body.map((paragraph) => (
                  <p key={paragraph.slice(0, 24)} className="mt-2 text-[13px] leading-7 text-ink-600">
                    {paragraph}
                  </p>
                ))}
              </section>
            ))}
          </div>

          <div className="mt-8 rounded-2xl bg-ink-50/80 p-5">
            <p className="text-[12.5px] font-semibold text-ink-900">Questions about this policy?</p>
            <p className="mt-1 text-[12px] text-ink-500">
              Email support@morgandeals.com or{" "}
              <Link href="/contact" className="font-semibold text-brand-600 hover:underline">
                send us a message
              </Link>
              .
            </p>
          </div>
        </article>
      </div>
    </div>
  );
}
