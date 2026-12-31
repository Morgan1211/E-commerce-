"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, Loader2 } from "lucide-react";
import { useStore } from "@/components/providers/store-provider";
import { ProductCard } from "./product-card";
import { EmptyState } from "@/components/ui/empty-state";
import type { Product } from "@/lib/types";

export function WishlistView() {
  const { wishlist, hydrated } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!hydrated) return;
    if (wishlist.length === 0) {
      setProducts([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetch(`/api/products?slugs=${encodeURIComponent(wishlist.join(","))}`)
      .then((response) => response.json())
      .then((data) => {
        if (!cancelled) setProducts(data.products ?? []);
      })
      .catch(() => setProducts([]))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [wishlist, hydrated]);

  const visible = products.filter((product) => wishlist.includes(product.slug));

  return (
    <div className="container-page py-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink-900">My wishlist</h1>
          <p className="mt-1 text-[13px] text-ink-500">
            {hydrated ? `${visible.length} saved item${visible.length === 1 ? "" : "s"}` : "Loading…"}
          </p>
        </div>
        <Link href="/products" className="btn btn-outline btn-md">
          Continue shopping
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="skeleton h-[340px] w-full" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Your wishlist is empty"
          description="Tap the heart on any product to save it here for later."
          actionLabel="Discover products"
          actionHref="/products"
        />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {visible.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {!hydrated && (
        <div className="mt-6 flex items-center gap-2 text-[12px] text-ink-400">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading your saved items…
        </div>
      )}
    </div>
  );
}
