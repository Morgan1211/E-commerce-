"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Banknote,
  Check,
  CreditCard,
  Loader2,
  Lock,
  MapPin,
  Phone,
  ShieldCheck,
  Smartphone,
  Store,
  Tag,
  Truck,
  User,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { useStore } from "@/components/providers/store-provider";
import { cn, formatMoney, GHANA_REGIONS, PAYMENT_CHANNELS } from "@/lib/utils";
import type { Address } from "@/lib/types";

const CITIES = [
  "Accra",
  "Kumasi",
  "Tema",
  "Takoradi",
  "Tamale",
  "Cape Coast",
  "Sunyani",
  "Ho",
  "Koforidua",
  "Techiman",
  "Wa",
  "Bolgatanga",
  "Obuasi",
  "Ashaiman",
  "Madina",
  "Kasoa",
];

type DeliveryMethod = "standard" | "express" | "pickup";

type SavedAddress = Address;

export function CheckoutForm({
  user,
  addresses,
  fees,
  freeShippingThreshold,
  storeName,
  storeAddress,
}: {
  user: { id: number; firstName: string; lastName: string; email: string; phone: string | null } | null;
  addresses: SavedAddress[];
  fees: { standard: number; express: number };
  freeShippingThreshold: number;
  storeName: string;
  storeAddress: string;
}) {
  const router = useRouter();
  const { items, subtotal, clearCart, setCartOpen } = useStore();

  const defaultAddress = addresses.find((address) => address.is_default === 1) ?? addresses[0];

  const [form, setForm] = useState({
    name: user ? `${user.firstName} ${user.lastName}` : "",
    email: user?.email ?? "",
    phone: user?.phone ?? defaultAddress?.phone ?? "",
    recipient_name: defaultAddress?.recipient_name ?? (user ? `${user.firstName} ${user.lastName}` : ""),
    addressPhone: defaultAddress?.phone ?? user?.phone ?? "",
    line1: defaultAddress?.line1 ?? "",
    area: defaultAddress?.area ?? "",
    city: defaultAddress?.city ?? "Kumasi",
    region: defaultAddress?.region ?? "Ashanti",
    landmark: defaultAddress?.landmark ?? "",
    note: "",
  });

  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>("standard");
  const [channel, setChannel] = useState<string>("mtn-momo");
  const [coupon, setCoupon] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number; message: string } | null>(null);
  const [couponBusy, setCouponBusy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [selectedSaved, setSelectedSaved] = useState<number | null>(defaultAddress?.id ?? null);

  useEffect(() => {
    const stored = window.localStorage.getItem("md_coupon");
    if (stored) setCoupon(stored);
  }, []);

  const shipping = useMemo(() => {
    if (deliveryMethod === "pickup") return 0;
    if (subtotal >= freeShippingThreshold) return 0;
    return deliveryMethod === "express" ? fees.express : fees.standard;
  }, [deliveryMethod, subtotal, freeShippingThreshold, fees]);

  const discount = appliedCoupon?.discount ?? 0;
  const total = Math.max(0, subtotal - discount + shipping);
  const etaLabel =
    deliveryMethod === "pickup"
      ? "Ready in 2 hours at our Kumasi pickup point"
      : deliveryMethod === "express"
        ? "Today, within 3 hours"
        : "Within 24 – 48 hours";

  function update(field: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
  }

  function applySavedAddress(address: SavedAddress) {
    setSelectedSaved(address.id);
    setForm((current) => ({
      ...current,
      recipient_name: address.recipient_name,
      addressPhone: address.phone,
      line1: address.line1,
      area: address.area ?? "",
      city: address.city,
      region: address.region,
      landmark: address.landmark ?? "",
    }));
  }

  async function applyCoupon() {
    if (!coupon.trim()) return;
    setCouponBusy(true);
    try {
      const response = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: coupon.trim(),
          items: items.map((item) => ({ productId: item.productId, quantity: item.quantity })),
          deliveryMethod,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Coupon not valid");
      setAppliedCoupon({ code: data.code, discount: data.discount, message: data.message });
      window.localStorage.setItem("md_coupon", data.code);
      toast.success("Coupon applied", { description: data.message });
    } catch (error) {
      setAppliedCoupon(null);
      toast.error(error instanceof Error ? error.message : "Coupon not valid");
    } finally {
      setCouponBusy(false);
    }
  }

  function validate() {
    const next: Record<string, string> = {};
    if (form.name.trim().length < 2) next.name = "Enter your full name";
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) next.email = "Enter a valid email address";
    if (form.phone.replace(/\D/g, "").length < 9) next.phone = "Enter a valid phone number";
    if (deliveryMethod !== "pickup") {
      if (form.recipient_name.trim().length < 2) next.recipient_name = "Who should we deliver to?";
      if (form.addressPhone.replace(/\D/g, "").length < 9) next.addressPhone = "Enter a valid delivery phone";
      if (form.line1.trim().length < 4) next.line1 = "Enter your street address";
      if (!form.city.trim()) next.city = "Select your city";
      if (!form.region.trim()) next.region = "Select your region";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function placeOrder() {
    if (items.length === 0) {
      toast.error("Your cart is empty");
      return;
    }
    if (!validate()) {
      toast.error("Please complete the highlighted fields");
      document.getElementById("checkout-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((item) => ({ productId: item.productId, quantity: item.quantity })),
          customer: { name: form.name, email: form.email, phone: form.phone },
          address: {
            recipient_name: form.recipient_name || form.name,
            phone: form.addressPhone || form.phone,
            line1: form.line1 || `${storeName} pickup point`,
            line2: null,
            area: form.area || null,
            city: form.city,
            region: form.region,
            landmark: form.landmark || null,
          },
          deliveryMethod,
          paymentChannel: channel,
          couponCode: appliedCoupon?.code ?? null,
          note: form.note || null,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error ?? "We could not place your order");
      }
      window.localStorage.removeItem("md_coupon");
      clearCart();
      setCartOpen(false);
      toast.success("Order placed!", { description: `Reference ${data.reference}` });
      router.push(data.redirect);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong");
      setSubmitting(false);
    }
  }

  if (items.length === 0 && !submitting) {
    return (
      <div className="container-page py-16 text-center">
        <h1 className="font-display text-2xl font-extrabold text-ink-900">Your cart is empty</h1>
        <p className="mt-2 text-[13px] text-ink-500">Add a few items before heading to checkout.</p>
        <Link href="/products" className="btn btn-primary btn-md mt-5">
          Browse products
        </Link>
      </div>
    );
  }

  return (
    <div className="container-page py-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink-900">Secure checkout</h1>
          <p className="mt-1 text-[13px] text-ink-500">
            {user ? `Signed in as ${user.email}` : "Checking out as a guest"}{" "}
            {!user && (
              <>
                ·{" "}
                <Link href="/auth/login?next=/checkout" className="font-semibold text-brand-600 hover:underline">
                  Sign in
                </Link>{" "}
                for faster checkout
              </>
            )}
          </p>
        </div>
        <div className="flex items-center gap-1.5 rounded-full bg-mint-50 px-3 py-1.5 text-[11.5px] font-semibold text-mint-700">
          <Lock className="h-3.5 w-3.5" /> 256-bit encrypted · Hubtel secured
        </div>
      </div>

      <div id="checkout-form" className="grid gap-6 lg:grid-cols-[1fr_400px]">
        <div className="space-y-4">
          {/* Contact */}
          <section className="rounded-2xl border border-ink-100 bg-white p-5 shadow-card">
            <StepHeading number={1} title="Contact details" icon={User} />
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label="Full name" error={errors.name}>
                <input
                  value={form.name}
                  onChange={(event) => update("name", event.target.value)}
                  className={cn("input", errors.name && "border-rose-400")}
                  placeholder="Kwabena Asare"
                  autoComplete="name"
                />
              </Field>
              <Field label="Phone number" error={errors.phone}>
                <input
                  value={form.phone}
                  onChange={(event) => update("phone", event.target.value)}
                  className={cn("input", errors.phone && "border-rose-400")}
                  placeholder="+233 24 000 0000"
                  autoComplete="tel"
                  inputMode="tel"
                />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Email address" error={errors.email}>
                  <input
                    value={form.email}
                    onChange={(event) => update("email", event.target.value)}
                    className={cn("input", errors.email && "border-rose-400")}
                    placeholder="you@email.com"
                    autoComplete="email"
                    type="email"
                  />
                </Field>
                <p className="mt-1.5 text-[11.5px] text-ink-400">
                  Your receipt and delivery updates are sent here.
                </p>
              </div>
            </div>
          </section>

          {/* Delivery */}
          <section className="rounded-2xl border border-ink-100 bg-white p-5 shadow-card">
            <StepHeading number={2} title="Delivery details" icon={MapPin} />

            {addresses.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {addresses.map((address) => (
                  <button
                    key={address.id}
                    onClick={() => applySavedAddress(address)}
                    className={cn(
                      "rounded-xl border px-3 py-2 text-left text-[12px] transition-colors",
                      selectedSaved === address.id
                        ? "border-brand-500 bg-brand-50"
                        : "border-ink-200 hover:border-ink-300",
                    )}
                  >
                    <span className="font-semibold text-ink-900">{address.label}</span>
                    <span className="block text-[11px] text-ink-500">
                      {address.line1}, {address.city}
                    </span>
                  </button>
                ))}
              </div>
            )}

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label="Recipient name" error={errors.recipient_name}>
                <input
                  value={form.recipient_name}
                  onChange={(event) => update("recipient_name", event.target.value)}
                  className={cn("input", errors.recipient_name && "border-rose-400")}
                  placeholder="Who is receiving this?"
                />
              </Field>
              <Field label="Delivery phone" error={errors.addressPhone}>
                <input
                  value={form.addressPhone}
                  onChange={(event) => update("addressPhone", event.target.value)}
                  className={cn("input", errors.addressPhone && "border-rose-400")}
                  placeholder="+233 24 000 0000"
                  inputMode="tel"
                />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Street address" error={errors.line1}>
                  <input
                    value={form.line1}
                    onChange={(event) => update("line1", event.target.value)}
                    className={cn("input", errors.line1 && "border-rose-400")}
                    placeholder="House number, street, apartment"
                    autoComplete="street-address"
                  />
                </Field>
              </div>
              <Field label="Area / suburb">
                <input
                  value={form.area}
                  onChange={(event) => update("area", event.target.value)}
                  className="input"
                  placeholder="Ahodwo"
                />
              </Field>
              <Field label="Landmark">
                <input
                  value={form.landmark}
                  onChange={(event) => update("landmark", event.target.value)}
                  className="input"
                  placeholder="Opposite the Shell station"
                />
              </Field>
              <Field label="City" error={errors.city}>
                <select
                  value={form.city}
                  onChange={(event) => update("city", event.target.value)}
                  className={cn("input", errors.city && "border-rose-400")}
                >
                  {CITIES.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Region" error={errors.region}>
                <select
                  value={form.region}
                  onChange={(event) => update("region", event.target.value)}
                  className={cn("input", errors.region && "border-rose-400")}
                >
                  {GHANA_REGIONS.map((region) => (
                    <option key={region} value={region}>
                      {region}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="mt-5">
              <p className="label">Delivery method</p>
              <div className="grid gap-2 sm:grid-cols-3">
                {[
                  { id: "standard" as DeliveryMethod, label: "Standard", copy: "24 – 48 hours", fee: subtotal >= freeShippingThreshold ? 0 : fees.standard, icon: Truck },
                  { id: "express" as DeliveryMethod, label: "Express", copy: "Within 3 hours", fee: subtotal >= freeShippingThreshold ? 0 : fees.express, icon: Zap },
                  { id: "pickup" as DeliveryMethod, label: "Pickup", copy: "Kumasi hub", fee: 0, icon: Store },
                ].map((option) => (
                  <button
                    key={option.id}
                    onClick={() => setDeliveryMethod(option.id)}
                    className={cn(
                      "flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all",
                      deliveryMethod === option.id
                        ? "border-brand-500 bg-brand-50 ring-1 ring-brand-500/20"
                        : "border-ink-200 hover:border-ink-300",
                    )}
                  >
                    <option.icon className={cn("mt-0.5 h-4 w-4", deliveryMethod === option.id ? "text-brand-600" : "text-ink-400")} />
                    <span className="min-w-0">
                      <span className="block text-[12.5px] font-semibold text-ink-900">{option.label}</span>
                      <span className="block text-[11px] text-ink-500">{option.copy}</span>
                      <span className="mt-0.5 block text-[11.5px] font-bold text-ink-900">
                        {option.fee === 0 ? "Free" : formatMoney(option.fee)}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
              <p className="mt-2 flex items-center gap-1.5 text-[11.5px] text-ink-500">
                <Truck className="h-3.5 w-3.5 text-brand-500" /> {etaLabel} · delivered by Ako riders
              </p>
              {deliveryMethod === "pickup" && (
                <p className="mt-1.5 rounded-lg bg-ink-50 px-3 py-2 text-[11.5px] text-ink-600">
                  Pickup point: {storeAddress}
                </p>
              )}
            </div>
          </section>

          {/* Payment */}
          <section className="rounded-2xl border border-ink-100 bg-white p-5 shadow-card">
            <StepHeading number={3} title="Payment method" icon={CreditCard} />
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {PAYMENT_CHANNELS.map((option) => {
                const active = channel === option.id;
                const Icon =
                  option.id === "card" ? CreditCard : option.id === "cash-on-delivery" ? Banknote : Smartphone;
                return (
                  <button
                    key={option.id}
                    onClick={() => setChannel(option.id)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl border p-3 text-left transition-all",
                      active
                        ? "border-brand-500 bg-brand-50 ring-1 ring-brand-500/20"
                        : "border-ink-200 hover:border-ink-300",
                    )}
                  >
                    <span
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-white"
                      style={{ backgroundColor: option.color }}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[12.5px] font-semibold text-ink-900">{option.label}</span>
                      <span className="block truncate text-[11px] text-ink-500">{option.hint}</span>
                    </span>
                    {active && <Check className="h-4 w-4 shrink-0 text-brand-600" />}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex items-start gap-2 rounded-xl bg-ink-50 px-3.5 py-3">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-mint-600" />
              <p className="text-[11.5px] leading-5 text-ink-600">
                {channel === "cash-on-delivery"
                  ? "Pay the rider in cash when your order arrives. Please have exact change ready."
                  : "You'll be securely redirected to Hubtel to approve the payment on your phone. Morgan Deals never stores your PIN."}
              </p>
            </div>
          </section>

          {/* Note */}
          <section className="rounded-2xl border border-ink-100 bg-white p-5 shadow-card">
            <StepHeading number={4} title="Order note (optional)" icon={Phone} />
            <textarea
              value={form.note}
              onChange={(event) => update("note", event.target.value)}
              placeholder="Delivery instructions, gate code, preferred time…"
              className="input mt-3 h-24 resize-none py-2.5"
              maxLength={500}
            />
          </section>
        </div>

        {/* Summary */}
        <aside className="lg:sticky lg:top-32 lg:self-start">
          <div className="rounded-2xl border border-ink-100 bg-white p-5 shadow-card">
            <h2 className="font-display text-base font-bold text-ink-900">
              Order summary <span className="text-ink-400">({items.length})</span>
            </h2>

            <ul className="mt-3 max-h-[260px] space-y-2.5 overflow-auto pr-1">
              {items.map((item) => (
                <li key={item.productId} className="flex gap-2.5">
                  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-ink-100 bg-white">
                    <Image src={item.image} alt="" fill sizes="48px" className="object-contain p-1" />
                    <span className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-ink-900 text-[9px] font-bold text-white">
                      {item.quantity}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-[11.5px] leading-snug text-ink-700">{item.name}</p>
                  </div>
                  <p className="text-[11.5px] font-semibold text-ink-900">
                    {formatMoney(item.price * item.quantity, { decimals: false })}
                  </p>
                </li>
              ))}
            </ul>

            <div className="mt-4 flex gap-2">
              <div className="relative flex-1">
                <Tag className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
                <input
                  value={coupon}
                  onChange={(event) => setCoupon(event.target.value.toUpperCase())}
                  placeholder="Coupon code"
                  className="input h-9 pl-9 text-[12px]"
                  aria-label="Coupon code"
                />
              </div>
              <button onClick={applyCoupon} disabled={couponBusy} className="btn btn-dark btn-sm">
                {couponBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Apply"}
              </button>
            </div>

            {appliedCoupon && (
              <div className="mt-2 flex items-center justify-between rounded-lg bg-mint-50 px-2.5 py-1.5">
                <p className="text-[11.5px] font-semibold text-mint-800">
                  {appliedCoupon.code} · −{formatMoney(appliedCoupon.discount)}
                </p>
                <button
                  onClick={() => {
                    setAppliedCoupon(null);
                    setCoupon("");
                    window.localStorage.removeItem("md_coupon");
                  }}
                  aria-label="Remove coupon"
                >
                  <X className="h-3.5 w-3.5 text-mint-700" />
                </button>
              </div>
            )}

            <dl className="mt-4 space-y-2 border-t border-ink-100 pt-4 text-[12.5px]">
              <div className="flex justify-between">
                <dt className="text-ink-500">Subtotal</dt>
                <dd className="font-semibold text-ink-900">{formatMoney(subtotal)}</dd>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-mint-700">
                  <dt>Discount</dt>
                  <dd className="font-semibold">− {formatMoney(discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-ink-500">Delivery</dt>
                <dd className="font-semibold text-ink-900">
                  {shipping === 0 ? <span className="text-mint-600">Free</span> : formatMoney(shipping)}
                </dd>
              </div>
              <div className="flex items-center justify-between border-t border-ink-100 pt-3">
                <dt className="font-display text-[14px] font-bold text-ink-900">Total due</dt>
                <dd className="font-display text-[20px] font-extrabold text-ink-900">{formatMoney(total)}</dd>
              </div>
            </dl>

            <button onClick={placeOrder} disabled={submitting} className="btn btn-primary btn-lg mt-4 w-full">
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Placing order…
                </>
              ) : (
                <>
                  {channel === "cash-on-delivery" ? "Place order" : "Pay"} {formatMoney(total)}
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>

            <p className="mt-3 text-center text-[11px] leading-4 text-ink-400">
              By placing this order you agree to our{" "}
              <Link href="/legal/terms" className="underline hover:text-ink-700">
                terms
              </Link>{" "}
              and{" "}
              <Link href="/legal/returns" className="underline hover:text-ink-700">
                returns policy
              </Link>
              .
            </p>
          </div>

          <div className="mt-3 flex items-center justify-center gap-4 rounded-xl border border-ink-100 bg-white px-4 py-3">
            <span className="flex items-center gap-1.5 text-[10.5px] font-semibold text-ink-500">
              <ShieldCheck className="h-3.5 w-3.5 text-mint-500" /> Buyer protection
            </span>
            <span className="flex items-center gap-1.5 text-[10.5px] font-semibold text-ink-500">
              <Truck className="h-3.5 w-3.5 text-brand-500" /> Ako delivery
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}

function StepHeading({ number, title, icon: Icon }: { number: number; title: string; icon: typeof User }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid h-7 w-7 place-items-center rounded-full bg-ink-900 text-[11px] font-bold text-white">
        {number}
      </span>
      <h2 className="flex items-center gap-2 font-display text-[15px] font-bold text-ink-900">
        <Icon className="h-4 w-4 text-ink-400" /> {title}
      </h2>
    </div>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
      {error && <p className="mt-1 text-[11px] font-medium text-rose-600">{error}</p>}
    </div>
  );
}
