"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { Heart, ShoppingCart, Check, Truck, Zap } from "lucide-react";
import { toast } from "sonner";
import { useStore } from "@/components/providers/store-provider";
import { Rating } from "@/components/ui/rating";
import { cn, discountLabel, formatMoney, percentOff } from "@/lib/utils";
import type { Product } from "@/lib/types";

export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const { addItem, toggleWishlist, isWishlisted, setCartOpen } = useStore();
  const [added, setAdded] = useState(false);
  const discount = discountLabel(product.price, product.compare_price);
  const wished = isWishlisted(product.slug);
  const outOfStock = product.stock <= 0;
  const lowStock = product.stock > 0 && product.stock <= 5;

  function handleAdd(event: React.MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (outOfStock) return;
    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.images[0] ?? "",
      price: product.price,
      comparePrice: product.compare_price,
      stock: product.stock,
      seller: product.seller,
    });
    setAdded(true);
    setCartOpen(true);
    toast.success("Added to cart", { description: product.name });
    setTimeout(() => setAdded(false), 1600);
  }

  function handleWish(event: React.MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    toggleWishlist(product.slug);
    toast(wished ? "Removed from wishlist" : "Saved to wishlist", { description: product.name });
  }

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-ink-100 bg-white transition-all duration-300 hover:-translate-y-1 hover:border-ink-200 hover:shadow-lift">
      <Link href={`/product/${product.slug}`} className="relative block overflow-hidden bg-white">
        <div className="relative aspect-square w-full">
          <Image
            src={product.images[0] ?? "/images/placeholder.png"}
            alt={product.name}
            fill
            priority={priority}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className={cn(
              "object-contain p-4 transition-transform duration-500 group-hover:scale-[1.06]",
              outOfStock && "opacity-50",
            )}
          />
        </div>

        <div className="absolute left-2.5 top-2.5 flex flex-col items-start gap-1.5">
          {discount && (
            <span className="rounded-md bg-brand-500 px-2 py-1 text-[10px] font-extrabold uppercase tracking-wide text-white shadow-sm">
              {discount}
            </span>
          )}
          {product.is_flash_sale && (
            <span className="flex items-center gap-1 rounded-md bg-ink-900 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
              <Zap className="h-2.5 w-2.5 text-amber-400" /> Flash
            </span>
          )}
          {product.free_shipping && (
            <span className="flex items-center gap-1 rounded-md bg-mint-500 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
              <Truck className="h-2.5 w-2.5" /> Free
            </span>
          )}
        </div>

        <button
          onClick={handleWish}
          aria-label={wished ? "Remove from wishlist" : "Save to wishlist"}
          className={cn(
            "absolute right-2.5 top-2.5 grid h-8 w-8 place-items-center rounded-full bg-white/90 backdrop-blur transition-all hover:scale-110",
            wished ? "text-rose-500" : "text-ink-400 hover:text-rose-500",
          )}
        >
          <Heart className={cn("h-4 w-4", wished && "fill-current")} />
        </button>

        {outOfStock && (
          <div className="absolute inset-0 grid place-items-center bg-white/60">
            <span className="rounded-full bg-ink-900 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-white">
              Out of stock
            </span>
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-3.5 pt-2">
        <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-ink-400">{product.brand}</p>
        <Link
          href={`/product/${product.slug}`}
          className="line-clamp-2 min-h-[36px] text-[13px] font-medium leading-[1.4] text-ink-800 transition-colors hover:text-brand-600"
        >
          {product.name}
        </Link>

        <div className="mt-1.5 flex items-center gap-1.5">
          <Rating value={product.rating_avg} size={11} showValue={false} />
          <span className="text-[11px] text-ink-400">
            {product.rating_avg.toFixed(1)} · {product.sold_count > 999 ? "1k+" : product.sold_count} sold
          </span>
        </div>

        <div className="mt-auto pt-2.5">
          <div className="flex items-baseline gap-1.5">
            <span className="font-display text-[17px] font-extrabold text-ink-900">
              {formatMoney(product.price, { decimals: false })}
            </span>
            {product.compare_price && product.compare_price > product.price && (
              <span className="text-[11px] text-ink-400 line-through">
                {formatMoney(product.compare_price, { decimals: false })}
              </span>
            )}
          </div>
          {product.compare_price && (
            <p className="text-[10.5px] font-semibold text-mint-600">
              Save {formatMoney(product.compare_price - product.price, { decimals: false })} ({percentOff(product.price, product.compare_price)}%)
            </p>
          )}

          <div className="mt-2 flex items-center gap-1.5">
            <button
              onClick={handleAdd}
              disabled={outOfStock}
              className={cn(
                "flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg text-[12px] font-semibold transition-all",
                outOfStock
                  ? "cursor-not-allowed bg-ink-100 text-ink-400"
                  : added
                    ? "bg-mint-500 text-white"
                    : "bg-ink-900 text-white hover:bg-brand-500",
              )}
            >
              {added ? <Check className="h-3.5 w-3.5" /> : <ShoppingCart className="h-3.5 w-3.5" />}
              {added ? "Added" : "Add to cart"}
            </button>
          </div>
          {lowStock && (
            <p className="mt-1.5 text-[10.5px] font-semibold text-brand-600">
              Only {product.stock} left — order soon
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
