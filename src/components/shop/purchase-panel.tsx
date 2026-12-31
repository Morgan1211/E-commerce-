"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  Check,
  ChevronRight,
  Heart,
  MapPin,
  RotateCcw,
  ShieldCheck,
  ShoppingCart,
  Store,
  Truck,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { useStore } from "@/components/providers/store-provider";
import { QuantityStepper } from "./quantity-stepper";
import { Rating } from "@/components/ui/rating";
import { cn, formatMoney, percentOff } from "@/lib/utils";
import type { Product } from "@/lib/types";

export function PurchasePanel({
  product,
  freeShippingThreshold,
}: {
  product: Product;
  freeShippingThreshold: number;
}) {
  const { addItem, setCartOpen, toggleWishlist, isWishlisted } = useStore();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const router = useRouter();

  const wished = isWishlisted(product.slug);
  const outOfStock = product.stock <= 0;
  const savings = product.compare_price ? product.compare_price - product.price : 0;
  const eligibleFreeShipping = product.price * quantity >= freeShippingThreshold || product.free_shipping === 1;

  function handleAdd(goToCheckout = false) {
    if (outOfStock) return;
    addItem(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        image: product.images[0] ?? "",
        price: product.price,
        comparePrice: product.compare_price,
        stock: product.stock,
        seller: product.seller,
      },
      quantity,
    );
    if (goToCheckout) {
      router.push("/checkout");
      return;
    }
    setAdded(true);
    setCartOpen(true);
    toast.success("Added to cart", { description: `${quantity} × ${product.name}` });
    setTimeout(() => setAdded(false), 1800);
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          {product.brand && (
            <span className="rounded-md bg-ink-100 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-ink-600">
              {product.brand}
            </span>
          )}
          {product.is_flash_sale && (
            <span className="flex items-center gap-1 rounded-md bg-brand-500 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
              <Zap className="h-2.5 w-2.5" /> Flash deal
            </span>
          )}
          {product.stock > 0 && product.stock <= 5 && (
            <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-amber-700">
              Only {product.stock} left
            </span>
          )}
        </div>

        <h1 className="mt-2 font-display text-[22px] font-extrabold leading-tight tracking-tight text-ink-900 sm:text-[27px]">
          {product.name}
        </h1>

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <Rating value={product.rating_avg} count={product.rating_count} />
          <span className="text-ink-200">|</span>
          <span className="text-[12.5px] text-ink-500">{product.sold_count.toLocaleString()} sold</span>
          <span className="text-ink-200">|</span>
          <span className="flex items-center gap-1 text-[12.5px] text-ink-500">
            <Store className="h-3.5 w-3.5" /> {product.seller ?? "Morgan Deals"}
            <BadgeCheck className="h-3.5 w-3.5 text-sky-500" />
          </span>
        </div>
      </div>

      <div className="rounded-2xl border border-ink-100 bg-ink-50/60 p-4">
        <div className="flex flex-wrap items-end gap-2.5">
          <span className="font-display text-[32px] font-extrabold leading-none tracking-tight text-ink-900">
            {formatMoney(product.price, { decimals: false })}
          </span>
          {product.compare_price && product.compare_price > product.price && (
            <>
              <span className="text-sm text-ink-400 line-through">
                {formatMoney(product.compare_price, { decimals: false })}
              </span>
              <span className="rounded-md bg-brand-500 px-1.5 py-0.5 text-[11px] font-extrabold text-white">
                -{percentOff(product.price, product.compare_price)}%
              </span>
            </>
          )}
        </div>
        {savings > 0 && (
          <p className="mt-1.5 text-[12.5px] font-semibold text-mint-600">
            You save {formatMoney(savings)} on this item
          </p>
        )}
        <p className={cn("mt-2 flex items-center gap-1.5 text-[12.5px] font-medium", outOfStock ? "text-rose-600" : "text-mint-700")}>
          <span className={cn("h-1.5 w-1.5 rounded-full", outOfStock ? "bg-rose-500" : "bg-mint-500")} />
          {outOfStock ? "Out of stock — check back soon" : `In stock · ${product.stock} available`}
        </p>
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <span className="text-[13px] font-semibold text-ink-700">Quantity</span>
          <QuantityStepper value={quantity} onChange={setQuantity} max={Math.max(1, product.stock)} />
          <span className="text-[12px] text-ink-400">Max {Math.max(1, product.stock)}</span>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => handleAdd(false)}
            disabled={outOfStock}
            className={cn("btn btn-lg flex-1", added ? "bg-mint-500 text-white" : "btn-primary")}
          >
            {added ? <Check className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
            {added ? "Added to cart" : "Add to cart"}
          </button>
          <button
            onClick={() => toggleWishlist(product.slug)}
            aria-label="Toggle wishlist"
            className={cn(
              "grid h-12 w-12 shrink-0 place-items-center rounded-xl border transition-colors",
              wished
                ? "border-rose-200 bg-rose-50 text-rose-500"
                : "border-ink-200 bg-white text-ink-400 hover:border-ink-300 hover:text-rose-500",
            )}
          >
            <Heart className={cn("h-5 w-5", wished && "fill-current")} />
          </button>
        </div>

        <button
          onClick={() => handleAdd(true)}
          disabled={outOfStock}
          className="btn btn-dark btn-lg w-full"
        >
          Buy now <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="divide-y divide-ink-100 rounded-2xl border border-ink-100">
        <InfoRow
          icon={Truck}
          title={eligibleFreeShipping ? "Free delivery" : "Delivery from GH₵ 25"}
          copy="Dispatched same day · Ako rider delivery"
        />
        <InfoRow icon={MapPin} title="Nationwide coverage" copy="All 16 regions, tracked end to end" />
        <InfoRow icon={RotateCcw} title="7-day easy returns" copy="Unused items in original packaging" />
        <InfoRow
          icon={ShieldCheck}
          title={product.warranty ?? "Genuine product guarantee"}
          copy="Verified seller · Hubtel secured payment"
        />
      </div>

      <div className="flex items-center gap-2 rounded-xl bg-mint-50 px-3.5 py-3">
        <ShieldCheck className="h-4 w-4 shrink-0 text-mint-600" />
        <p className="text-[12px] leading-5 text-mint-800">
          <span className="font-bold">Buyer protection.</span> Pay securely with MTN MoMo, Telecel Cash, card
          or cash on delivery.
        </p>
      </div>
    </div>
  );
}

function InfoRow({
  icon: Icon,
  title,
  copy,
}: {
  icon: typeof Truck;
  title: string;
  copy: string;
}) {
  return (
    <div className="flex items-start gap-3 p-3.5">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-ink-50">
        <Icon className="h-4 w-4 text-ink-600" />
      </span>
      <div>
        <p className="text-[12.5px] font-semibold text-ink-900">{title}</p>
        <p className="text-[11.5px] text-ink-400">{copy}</p>
      </div>
    </div>
  );
}
