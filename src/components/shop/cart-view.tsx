"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Loader2, ShoppingBag, Tag, Trash2, Truck, X } from "lucide-react";
import { toast } from "sonner";
import { useStore } from "@/components/providers/store-provider";
import { QuantityStepper } from "./quantity-stepper";
import { EmptyState } from "@/components/ui/empty-state";
import { formatMoney } from "@/lib/utils";

export function CartView({ freeShippingThreshold, standardFee }: { freeShippingThreshold: number; standardFee: number }) {
  const { items, removeItem, setQuantity, subtotal, cartCount, clearCart } = useStore();
  const [coupon, setCoupon] = useState("");
  const [applied, setApplied] = useState<{ code: string; discount: number; message: string } | null>(null);
  const [checking, setChecking] = useState(false);

  const shipping = subtotal >= freeShippingThreshold || subtotal === 0 ? 0 : standardFee;
  const discount = applied?.discount ?? 0;
  const total = Math.max(0, subtotal - discount + shipping);

  async function applyCoupon() {
    if (!coupon.trim()) return;
    setChecking(true);
    try {
      const response = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: coupon.trim(),
          items: items.map((item) => ({ productId: item.productId, quantity: item.quantity })),
          deliveryMethod: "standard",
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Coupon not valid");
      setApplied({ code: data.code, discount: data.discount, message: data.message });
      toast.success("Coupon applied", { description: data.message });
      if (typeof window !== "undefined") window.localStorage.setItem("md_coupon", data.code);
    } catch (error) {
      setApplied(null);
      toast.error(error instanceof Error ? error.message : "Coupon not valid");
    } finally {
      setChecking(false);
    }
  }

  if (cartCount === 0) {
    return (
      <div className="container-page py-16">
        <EmptyState
          icon={ShoppingBag}
          title="Your cart is empty"
          description="Looks like you haven't added anything yet. Explore trending deals and start filling it up."
          actionLabel="Start shopping"
          actionHref="/products"
        />
      </div>
    );
  }

  return (
    <div className="container-page py-6">
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink-900">Shopping cart</h1>
          <p className="mt-1 text-[13px] text-ink-500">{cartCount} item{cartCount > 1 ? "s" : ""} ready to check out</p>
        </div>
        <button onClick={clearCart} className="text-[12.5px] font-medium text-ink-400 hover:text-rose-500">
          Clear cart
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-3">
          {subtotal < freeShippingThreshold && (
            <div className="flex items-center gap-2.5 rounded-xl border border-brand-100 bg-brand-50 px-4 py-3">
              <Truck className="h-4 w-4 shrink-0 text-brand-600" />
              <p className="text-[12.5px] text-brand-800">
                Add <span className="font-bold">{formatMoney(freeShippingThreshold - subtotal)}</span> more to
                unlock free delivery.
              </p>
            </div>
          )}

          {items.map((item) => (
            <div
              key={item.productId}
              className="flex gap-4 rounded-2xl border border-ink-100 bg-white p-3.5 shadow-card"
            >
              <Link
                href={`/product/${item.slug}`}
                className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-ink-100 bg-white"
              >
                <Image src={item.image} alt={item.name} fill sizes="96px" className="object-contain p-2" />
              </Link>

              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      href={`/product/${item.slug}`}
                      className="line-clamp-2 text-[13.5px] font-semibold leading-snug text-ink-900 hover:text-brand-600"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-0.5 text-[11.5px] text-ink-400">
                      Sold by {item.seller ?? "Morgan Deals"} · In stock
                    </p>
                  </div>
                  <button
                    onClick={() => removeItem(item.productId)}
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-ink-300 hover:bg-rose-50 hover:text-rose-500"
                    aria-label={`Remove ${item.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-2">
                  <div className="flex items-center gap-3">
                    <QuantityStepper
                      value={item.quantity}
                      max={item.stock}
                      onChange={(quantity) => setQuantity(item.productId, quantity)}
                    />
                    <span className="text-[12px] text-ink-400">{formatMoney(item.price)} each</span>
                  </div>
                  <p className="font-display text-[17px] font-extrabold text-ink-900">
                    {formatMoney(item.price * item.quantity)}
                  </p>
                </div>
              </div>
            </div>
          ))}

          <Link href="/products" className="btn btn-outline btn-md">
            Continue shopping
          </Link>
        </div>

        <aside className="lg:sticky lg:top-32 lg:self-start">
          <div className="rounded-2xl border border-ink-100 bg-white p-5 shadow-card">
            <h2 className="font-display text-base font-bold text-ink-900">Order summary</h2>

            <div className="mt-4 flex gap-2">
              <div className="relative flex-1">
                <Tag className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
                <input
                  value={coupon}
                  onChange={(event) => setCoupon(event.target.value.toUpperCase())}
                  placeholder="Coupon code"
                  className="input h-10 pl-9 text-[13px]"
                  aria-label="Coupon code"
                />
              </div>
              <button onClick={applyCoupon} disabled={checking} className="btn btn-dark btn-md">
                {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : "Apply"}
              </button>
            </div>

            {applied && (
              <div className="mt-2.5 flex items-start justify-between gap-2 rounded-lg bg-mint-50 px-3 py-2">
                <div>
                  <p className="text-[12px] font-bold text-mint-800">{applied.code} applied</p>
                  <p className="text-[11px] text-mint-700">{applied.message}</p>
                </div>
                <button
                  onClick={() => {
                    setApplied(null);
                    setCoupon("");
                    window.localStorage.removeItem("md_coupon");
                  }}
                  aria-label="Remove coupon"
                  className="text-mint-700 hover:text-mint-900"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <dl className="mt-4 space-y-2.5 border-t border-ink-100 pt-4 text-[13px]">
              <div className="flex justify-between">
                <dt className="text-ink-500">Subtotal</dt>
                <dd className="font-semibold text-ink-900">{formatMoney(subtotal)}</dd>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-mint-700">
                  <dt>Coupon discount</dt>
                  <dd className="font-semibold">− {formatMoney(discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-ink-500">Delivery</dt>
                <dd className="font-semibold text-ink-900">
                  {shipping === 0 ? <span className="text-mint-600">Free</span> : formatMoney(shipping)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-ink-100 pt-3">
                <dt className="font-display text-[15px] font-bold text-ink-900">Total</dt>
                <dd className="font-display text-[19px] font-extrabold text-ink-900">{formatMoney(total)}</dd>
              </div>
            </dl>

            <Link href="/checkout" className="btn btn-primary btn-lg mt-4 w-full">
              Proceed to checkout <ArrowRight className="h-4 w-4" />
            </Link>

            <ul className="mt-4 space-y-1.5">
              {["Secure Hubtel payment", "Ako rider delivery", "7-day returns"].map((item) => (
                <li key={item} className="flex items-center gap-1.5 text-[11.5px] text-ink-400">
                  <span className="h-1 w-1 rounded-full bg-mint-400" /> {item}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
