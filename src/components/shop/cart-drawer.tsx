"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect } from "react";
import { ShoppingBag, Trash2, X, ArrowRight, ShieldCheck, Truck } from "lucide-react";
import { useStore } from "@/components/providers/store-provider";
import { QuantityStepper } from "./quantity-stepper";
import { formatMoney } from "@/lib/utils";

const FREE_SHIPPING_THRESHOLD = 500;

export function CartDrawer() {
  const { items, isCartOpen, setCartOpen, removeItem, setQuantity, subtotal, cartCount } = useStore();

  useEffect(() => {
    document.body.style.overflow = isCartOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isCartOpen]);

  if (!isCartOpen) return null;

  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const progress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

  return (
    <div className="fixed inset-0 z-[70]">
      <div className="absolute inset-0 bg-ink-950/50 backdrop-blur-sm animate-fade-in" onClick={() => setCartOpen(false)} />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-ink-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-[18px] w-[18px] text-brand-500" />
            <h2 className="font-display text-base font-bold text-ink-900">
              Your cart {cartCount > 0 && <span className="text-ink-400">({cartCount})</span>}
            </h2>
          </div>
          <button
            onClick={() => setCartOpen(false)}
            className="grid h-9 w-9 place-items-center rounded-full bg-ink-50 text-ink-500 transition-colors hover:bg-ink-100"
            aria-label="Close cart"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {items.length > 0 && (
          <div className="border-b border-ink-100 bg-ink-50/60 px-5 py-3">
            <p className="mb-2 text-[12px] font-medium text-ink-600">
              {remaining > 0 ? (
                <>
                  Add <span className="font-bold text-brand-600">{formatMoney(remaining)}</span> more for free delivery
                </>
              ) : (
                <span className="flex items-center gap-1.5 font-semibold text-mint-600">
                  <Truck className="h-3.5 w-3.5" /> You’ve unlocked free delivery
                </span>
              )}
            </p>
            <div className="h-1.5 overflow-hidden rounded-full bg-ink-200">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-600 transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-ink-50">
                <ShoppingBag className="h-7 w-7 text-ink-300" />
              </div>
              <p className="font-display text-base font-bold text-ink-900">Your cart is empty</p>
              <p className="mt-1 max-w-[240px] text-[13px] text-ink-500">
                Browse our deals and add something you love.
              </p>
              <Link href="/products" onClick={() => setCartOpen(false)} className="btn btn-primary btn-md mt-5">
                Start shopping
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-ink-100">
              {items.map((item) => (
                <li key={item.productId} className="flex gap-3 py-3.5">
                  <Link
                    href={`/product/${item.slug}`}
                    onClick={() => setCartOpen(false)}
                    className="relative h-[74px] w-[74px] shrink-0 overflow-hidden rounded-xl border border-ink-100 bg-white"
                  >
                    <Image src={item.image} alt={item.name} fill sizes="74px" className="object-contain p-1.5" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/product/${item.slug}`}
                      onClick={() => setCartOpen(false)}
                      className="line-clamp-2 text-[13px] font-medium leading-snug text-ink-800 hover:text-brand-600"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-0.5 text-[11px] text-ink-400">{item.seller ?? "Morgan Deals"}</p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <QuantityStepper
                        value={item.quantity}
                        max={item.stock}
                        size="sm"
                        onChange={(quantity) => setQuantity(item.productId, quantity)}
                      />
                      <div className="text-right">
                        <p className="text-[13px] font-bold text-ink-900">
                          {formatMoney(item.price * item.quantity)}
                        </p>
                        <button
                          onClick={() => removeItem(item.productId)}
                          className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-ink-400 transition-colors hover:text-rose-500"
                        >
                          <Trash2 className="h-3 w-3" /> Remove
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-ink-100 bg-white px-5 py-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[13px] text-ink-500">Subtotal</span>
              <span className="font-display text-lg font-extrabold text-ink-900">{formatMoney(subtotal)}</span>
            </div>
            <div className="flex flex-col gap-2">
              <Link href="/checkout" onClick={() => setCartOpen(false)} className="btn btn-primary btn-lg w-full">
                Checkout securely <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/cart" onClick={() => setCartOpen(false)} className="btn btn-outline btn-md w-full">
                View full cart
              </Link>
            </div>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-ink-400">
              <ShieldCheck className="h-3.5 w-3.5 text-mint-500" /> Secured by Hubtel · Delivery by Ako
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}
