import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Check, ShieldCheck, Truck, Star } from "lucide-react";
import { Logo } from "@/components/layout/logo";

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-[calc(100vh-112px)] lg:grid-cols-2">
      <div className="flex flex-col justify-center px-5 py-10 sm:px-10 lg:px-16">
        <div className="mx-auto w-full max-w-sm">
          <Link href="/" className="mb-8 inline-flex items-center gap-1.5 text-[12.5px] text-ink-500 hover:text-ink-900">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to store
          </Link>
          <Logo showTagline />
          <h1 className="mt-7 font-display text-[26px] font-extrabold tracking-tight text-ink-900">{title}</h1>
          <p className="mb-6 mt-1 text-[13px] text-ink-500">{subtitle}</p>
          {children}
        </div>
      </div>

      <div className="relative hidden bg-ink-950 lg:block">
        <Image
          src="/images/brand/hero-2.jpg"
          alt="Shopping with Morgan Deals"
          fill
          sizes="50vw"
          className="object-cover opacity-90"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/60 to-ink-950/20" />
        <div className="absolute inset-x-0 bottom-0 p-10">
          <div className="mb-5 flex items-center gap-1">
            {Array.from({ length: 5 }).map((_, index) => (
              <Star key={index} className="h-4 w-4 text-amber-400" fill="currentColor" strokeWidth={0} />
            ))}
            <span className="ml-2 text-[12px] font-semibold text-white/80">4.8 / 5 from 12,400+ shoppers</span>
          </div>
          <p className="max-w-md font-display text-[24px] font-extrabold leading-tight text-white">
            Join thousands of Ghanaians shopping smarter every day.
          </p>
          <ul className="mt-5 space-y-2.5">
            {[
              { icon: Truck, text: "Free delivery on orders over GH₵500" },
              { icon: ShieldCheck, text: "Pay securely with MoMo, card or cash on delivery" },
              { icon: Check, text: "7-day returns on every order" },
            ].map((item) => (
              <li key={item.text} className="flex items-center gap-2.5 text-[12.5px] text-white/75">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-white/10">
                  <item.icon className="h-3 w-3 text-brand-400" />
                </span>
                {item.text}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
